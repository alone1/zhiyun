"""
博客业务逻辑层

查询接口（已暴露端点）：
- list_posts：分页列表
- get_post_detail：详情 + 相关推荐
- get_meta：分类/标签/归档/最新 聚合

管理端 CRUD 预留（本阶段不暴露端点，后续管理系统直接复用）：
- create_post / update_post / delete_post
- rename_tag / delete_tag
"""
from collections import Counter
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import select, func, or_, and_, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.blog import BlogCategory, BlogPost, BlogTag
from app.models.user import User
from app.schemas.blog import (
    BlogAuthor,
    BlogArchiveYear,
    BlogCategoryInfo,
    BlogDetail,
    BlogListItem,
    BlogMeta,
    BlogTagInfo,
)
from app.utils.permissions import is_admin

# 相关推荐候选上限（内存筛选前先取最近 N 篇可见文章）
_RELATED_CANDIDATE_LIMIT = 20


def _visible_conditions(user: Optional[User]) -> list:
    """可见性过滤条件（list/meta/related 复用）：仅已发布；private 仅作者/管理员。"""
    conds = [BlogPost.status == "published"]
    if user is None:
        conds.append(BlogPost.visibility == "public")
    elif not is_admin(user):
        conds.append(
            or_(
                BlogPost.visibility == "public",
                and_(BlogPost.visibility == "private", BlogPost.author_id == user.id),
            )
        )
    return conds


async def load_category_names(db: AsyncSession) -> dict[str, str]:
    """分类注册表 → {slug: name} 映射"""
    rows = (await db.execute(select(BlogCategory))).scalars().all()
    return {c.slug: c.name for c in rows}


def serialize_item(post: BlogPost, category_names: dict[str, str]) -> BlogListItem:
    """ORM → BlogListItem（category_name 由分类注册表填充）。唯一序列化出口。"""
    return BlogListItem(
        id=post.id,
        slug=post.slug,
        title=post.title,
        excerpt=post.excerpt,
        cover_image=post.cover_image,
        category=post.category,
        category_name=category_names.get(post.category),
        tags=list(post.tags),
        visibility=post.visibility,
        status=post.status,
        reading_time=post.reading_time,
        featured=post.featured,
        published_at=post.published_at,
        updated_at=post.updated_at,
        author=BlogAuthor(id=post.author.id, user_name=post.author.user_name),
    )


# ── 查询 ──────────────────────────────────────────────

async def list_posts(
    db: AsyncSession,
    *,
    page: int,
    page_size: int,
    category: Optional[str] = None,
    tag: Optional[str] = None,
    current_user: Optional[User] = None,
) -> tuple[list[BlogListItem], int]:
    """分页列表（published_at 倒序）。返回 (items, total)。"""
    conds = _visible_conditions(current_user)
    if category:
        conds.append(BlogPost.category == category)
    if tag:
        conds.append(BlogPost.tags.any(tag))

    total = (
        await db.execute(select(func.count(BlogPost.id)).where(*conds))
    ).scalar_one()

    stmt = (
        select(BlogPost)
        .where(*conds)
        .order_by(BlogPost.published_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    posts = (await db.execute(stmt)).scalars().all()

    category_names = await load_category_names(db)
    return [serialize_item(p, category_names) for p in posts], total


async def get_post_by_slug(db: AsyncSession, slug: str) -> Optional[BlogPost]:
    """按 slug 裸查询（不含可见性判断，404/403 由路由判定）。"""
    return (
        await db.execute(select(BlogPost).where(BlogPost.slug == slug))
    ).scalar_one_or_none()


async def get_related_posts(
    db: AsyncSession,
    post: BlogPost,
    current_user: Optional[User],
    limit: int = 3,
) -> list[BlogPost]:
    """相关推荐：同分类优先，其次共享标签，再按时间倒序补足（与 mock 行为一致）。"""
    conds = _visible_conditions(current_user)
    conds.append(BlogPost.id != post.id)
    stmt = (
        select(BlogPost)
        .where(*conds)
        .order_by(BlogPost.published_at.desc())
        .limit(_RELATED_CANDIDATE_LIMIT)
    )
    candidates = (await db.execute(stmt)).scalars().all()

    post_tags = set(post.tags)
    same_category = [p for p in candidates if p.category == post.category]
    shared_tags = [
        p for p in candidates if p not in same_category and set(p.tags) & post_tags
    ]
    others = [p for p in candidates if p not in same_category and p not in shared_tags]
    return (same_category + shared_tags + others)[:limit]


async def get_post_detail(
    db: AsyncSession,
    post: BlogPost,
    current_user: Optional[User],
) -> BlogDetail:
    """组装详情响应：列表字段 + 正文 + 相关推荐。"""
    related = await get_related_posts(db, post, current_user, limit=3)
    category_names = await load_category_names(db)
    item = serialize_item(post, category_names)
    return BlogDetail(
        **item.model_dump(),
        content=post.content,
        related_posts=[serialize_item(p, category_names) for p in related],
    )


async def get_meta(db: AsyncSession, current_user: Optional[User]) -> BlogMeta:
    """聚合元信息（首页统计/侧边栏）。所有统计均遵守可见性规则（private 仅作者/管理员计入）。

    不包含列表内容：归档数据在 get_archive，由独立的 /blog/archive 端点按需提供。
    """
    conds = _visible_conditions(current_user)

    total_posts = (
        await db.execute(select(func.count(BlogPost.id)).where(*conds))
    ).scalar_one()

    featured_post = (
        await db.execute(
            select(BlogPost)
            .where(*conds, BlogPost.featured.is_(True))
            .order_by(BlogPost.published_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()

    visible_posts = (await db.execute(select(BlogPost).where(*conds))).scalars().all()

    # 分类：注册表全量 + 可见文章计数（0 篇也返回，保持侧边栏布局）
    category_rows = (await db.execute(select(BlogCategory))).scalars().all()
    cat_counts = Counter(p.category for p in visible_posts)
    categories = [
        BlogCategoryInfo(
            slug=c.slug,
            name=c.name,
            color=c.color,
            description=c.description,
            count=cat_counts.get(c.slug, 0),
        )
        for c in category_rows
    ]
    # 按计数倒序（同计数按 slug），大分类靠前
    categories.sort(key=lambda c: (-c.count, c.slug))

    # 标签：注册表全量 + 可见文章计数；未注册的孤儿 slug 兜底显示原串
    tag_rows = (await db.execute(select(BlogTag))).scalars().all()
    tag_counts = Counter()
    for p in visible_posts:
        for t in p.tags:
            tag_counts[t] += 1
    registered_slugs = {t.slug for t in tag_rows}
    tags = [
        BlogTagInfo(slug=t.slug, name=t.name, color=t.color, count=tag_counts.get(t.slug, 0))
        for t in tag_rows
    ]
    tags.extend(
        BlogTagInfo(slug=s, name=s, color=None, count=tag_counts[s])
        for s in sorted(set(tag_counts) - registered_slugs)
    )
    tags.sort(key=lambda t: (-t.count, t.slug))

    # 最近 5 篇
    recent_posts = (
        await db.execute(
            select(BlogPost)
            .where(*conds)
            .order_by(BlogPost.published_at.desc())
            .limit(5)
        )
    ).scalars().all()

    category_names = {c.slug: c.name for c in category_rows}
    return BlogMeta(
        total_posts=total_posts,
        featured_post=serialize_item(featured_post, category_names) if featured_post else None,
        categories=categories,
        tags=tags,
        recent_posts=[serialize_item(p, category_names) for p in recent_posts],
    )


async def get_archive(
    db: AsyncSession,
    current_user: Optional[User],
) -> list[BlogArchiveYear]:
    """归档数据（按年分组：年降序，年内按发布时间倒序）。遵守可见性规则。"""
    conds = _visible_conditions(current_user)
    visible_posts = (await db.execute(select(BlogPost).where(*conds))).scalars().all()

    by_year: dict[str, list[BlogPost]] = {}
    for p in visible_posts:
        by_year.setdefault(str(p.published_at.year), []).append(p)

    category_names = await load_category_names(db)
    return [
        BlogArchiveYear(
            year=year,
            posts=[
                serialize_item(p, category_names)
                for p in sorted(posts_of_year, key=lambda x: x.published_at, reverse=True)
            ],
        )
        for year, posts_of_year in sorted(by_year.items(), reverse=True)
    ]


# ── 管理端 CRUD 预留（后续博客管理系统复用，本阶段不暴露端点） ──

async def create_post(
    db: AsyncSession,
    *,
    slug: str,
    title: str,
    excerpt: str,
    content: str,
    category: str,
    tags: list[str],
    author_id: str,
    cover_image: Optional[str] = None,
    reading_time: Optional[int] = None,
    featured: bool = False,
    visibility: str = "public",
    status: str = "draft",
    published_at: Optional[datetime] = None,
) -> BlogPost:
    """创建文章。slug 已存在抛 ValueError。"""
    exists = (
        await db.execute(select(BlogPost.id).where(BlogPost.slug == slug))
    ).scalar_one_or_none()
    if exists is not None:
        raise ValueError("文章别名已存在")

    post = BlogPost(
        slug=slug,
        title=title,
        excerpt=excerpt,
        content=content,
        cover_image=cover_image,
        category=category,
        tags=tags,
        visibility=visibility,
        status=status,
        author_id=author_id,
        published_at=published_at or datetime.now(timezone.utc),
        reading_time=reading_time,
        featured=featured,
    )
    db.add(post)
    return post


async def update_post(db: AsyncSession, post: BlogPost, **fields) -> BlogPost:
    """更新文章字段（仅更新传入的非 None 字段）。"""
    for key, value in fields.items():
        if value is not None and hasattr(post, key):
            setattr(post, key, value)
    return post


async def delete_post(db: AsyncSession, post: BlogPost) -> None:
    """删除文章。"""
    await db.delete(post)


async def rename_tag(db: AsyncSession, slug: str, name: str) -> BlogTag:
    """标签改名：只改注册表，文章数组仍存 slug，不受影响。"""
    tag = await db.get(BlogTag, slug)
    if tag is None:
        raise ValueError("标签不存在")
    tag.name = name
    return tag


async def delete_tag(db: AsyncSession, slug: str) -> None:
    """删除标签：删注册表行 + 清理所有文章 tags 数组中的该 slug，保证一致性。"""
    tag = await db.get(BlogTag, slug)
    if tag is None:
        raise ValueError("标签不存在")
    await db.delete(tag)
    await db.execute(
        update(BlogPost)
        .where(BlogPost.tags.any(slug))
        .values(tags=func.array_remove(BlogPost.tags, slug))
    )
