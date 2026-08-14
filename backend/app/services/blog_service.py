"""
博客业务逻辑层

查询接口（公开读面 /blog）：
- list_posts：分页列表
- get_post_detail：详情 + 相关推荐
- get_meta：分类/标签/归档/最新 聚合

管理端接口（/admin，见 app/api/v1/admin.py）：
- admin_list_posts / get_post_by_id：管理列表与详情定位
- create_post / update_post / delete_post
- 分类/标签注册表 CRUD（含引用计数与级联清理）
"""
import re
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


# ── 管理端：派生与引用校验 ──────────────────────────────

# 摘要派生时去除的 Markdown 语法（代码块/链接/图片/标题/引用/粗斜体/行内代码）
_MD_NOISE = re.compile(
    r"```.*?```|`[^`]*`|!\[[^\]]*\]\([^)]*\)|\[([^\]]*)\]\([^)]*\)|"
    r"[#>*~\-]+|\s+",
    re.S,
)


def derive_excerpt(content: str, limit: int = 200) -> str:
    """从 Markdown 正文派生摘要：去语法噪声、压缩空白后截取前 limit 字符。"""
    plain = _MD_NOISE.sub(" ", content).strip()
    return plain[:limit] + ("…" if len(plain) > limit else "")


def estimate_reading_time(content: str, cpm: int = 400) -> int:
    """按纯文本字数估算阅读分钟数（中文约 400 字/分钟），下限 1。"""
    chars = len(_MD_NOISE.sub("", content))
    return max(1, round(chars / cpm))


async def validate_registry_refs(db: AsyncSession, *, category: str, tags: list[str]) -> None:
    """校验分类/标签 slug 均存在于注册表，否则 ValueError（消息含未知 slug 清单）。"""
    if await db.get(BlogCategory, category) is None:
        raise ValueError(f"分类不存在：{category}")
    if tags:
        registered = (
            await db.execute(select(BlogTag.slug).where(BlogTag.slug.in_(tags)))
        ).scalars().all()
        unknown = set(tags) - set(registered)
        if unknown:
            raise ValueError("标签不存在：" + ", ".join(sorted(unknown)))


async def slug_available(
    db: AsyncSession,
    slug: str,
    *,
    exclude_id: Optional[str] = None,
) -> bool:
    """slug 是否可用（更新时可排除自身）。DB 唯一索引为并发兜底。"""
    conds = [BlogPost.slug == slug]
    if exclude_id is not None:
        conds.append(BlogPost.id != exclude_id)
    return (
        await db.execute(select(BlogPost.id).where(*conds))
    ).scalar_one_or_none() is None


# ── 管理端：文章 ────────────────────────────────────────

async def admin_list_posts(
    db: AsyncSession,
    *,
    page: int,
    page_size: int,
    status: Optional[str] = None,
    visibility: Optional[str] = None,
    category: Optional[str] = None,
    keyword: Optional[str] = None,
    current_user: Optional[User] = None,
) -> tuple[list[BlogListItem], int]:
    """管理端列表：admin 看全部（含草稿/私密），普通作者仅自己的文章。

    与公开读面 _visible_conditions 完全独立的条件集，避免权限逻辑叠加。
    """
    conds: list = []
    if not is_admin(current_user):  # 路由保证 current_user 非空（get_current_user）
        conds.append(BlogPost.author_id == current_user.id)
    if status:
        conds.append(BlogPost.status == status)
    if visibility:
        conds.append(BlogPost.visibility == visibility)
    if category:
        conds.append(BlogPost.category == category)
    if keyword:
        conds.append(BlogPost.title.ilike(f"%{keyword}%"))

    total = (
        await db.execute(select(func.count(BlogPost.id)).where(*conds))
    ).scalar_one()

    stmt = (
        select(BlogPost)
        .where(*conds)
        .order_by(func.coalesce(BlogPost.updated_at, BlogPost.created_at).desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    posts = (await db.execute(stmt)).scalars().all()

    category_names = await load_category_names(db)
    return [serialize_item(p, category_names) for p in posts], total


async def get_post_by_id(db: AsyncSession, post_id: str) -> Optional[BlogPost]:
    """按 id 裸查询（不含权限判断，403/404 由路由判定）。"""
    return (
        await db.execute(select(BlogPost).where(BlogPost.id == post_id))
    ).scalar_one_or_none()


async def create_post(
    db: AsyncSession,
    *,
    slug: str,
    title: str,
    excerpt: Optional[str],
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
    """创建文章。slug 已存在抛 ValueError。

    摘要/阅读时长缺省时由正文派生；published_at 列 NOT NULL，草稿以当前时间占位。
    """
    if not await slug_available(db, slug):
        raise ValueError("文章别名已存在")

    post = BlogPost(
        slug=slug,
        title=title,
        excerpt=excerpt or derive_excerpt(content),
        content=content,
        cover_image=cover_image,
        category=category,
        tags=tags,
        visibility=visibility,
        status=status,
        author_id=author_id,
        published_at=published_at or datetime.now(timezone.utc),
        reading_time=reading_time if reading_time is not None else estimate_reading_time(content),
        featured=featured,
    )
    db.add(post)
    return post


async def update_post(db: AsyncSession, post: BlogPost, fields: dict) -> BlogPost:
    """按提供字段更新文章（含显式置空的可空字段）。

    - slug 变更时重查唯一性（ValueError）
    - status 从 draft → published 时覆写 published_at
    - 更新后摘要/阅读时长为空时按最新正文重新派生
    """
    if "slug" in fields and fields["slug"] != post.slug:
        if not await slug_available(db, fields["slug"], exclude_id=post.id):
            raise ValueError("文章别名已存在")

    if fields.get("status") == "published" and post.status == "draft":
        post.published_at = datetime.now(timezone.utc)

    for key, value in fields.items():
        setattr(post, key, value)

    if not post.excerpt:
        post.excerpt = derive_excerpt(post.content)
    if post.reading_time is None:
        post.reading_time = estimate_reading_time(post.content)
    return post


async def delete_post(db: AsyncSession, post: BlogPost) -> None:
    """删除文章。"""
    await db.delete(post)


# ── 管理端：分类 / 标签注册表 ────────────────────────────

async def list_categories(db: AsyncSession) -> list[BlogCategoryInfo]:
    """管理端分类列表：注册表全量 + 全部文章（含草稿）引用计数。"""
    rows = (await db.execute(select(BlogCategory))).scalars().all()
    counts = Counter((await db.execute(select(BlogPost.category))).scalars().all())
    return [
        BlogCategoryInfo(
            slug=c.slug,
            name=c.name,
            color=c.color,
            description=c.description,
            count=counts.get(c.slug, 0),
        )
        for c in rows
    ]


async def count_category_posts(db: AsyncSession, slug: str) -> int:
    """某分类下的文章数（含草稿）。"""
    return (
        await db.execute(
            select(func.count(BlogPost.id)).where(BlogPost.category == slug)
        )
    ).scalar_one()


async def create_category(
    db: AsyncSession,
    *,
    slug: str,
    name: str,
    color: Optional[str] = None,
    description: Optional[str] = None,
) -> BlogCategory:
    """创建分类。slug 已存在抛 ValueError。"""
    if await db.get(BlogCategory, slug) is not None:
        raise ValueError("分类别名已存在")
    category = BlogCategory(slug=slug, name=name, color=color, description=description)
    db.add(category)
    return category


async def update_category(
    db: AsyncSession,
    category: BlogCategory,
    *,
    name: str,
    color: Optional[str] = None,
    description: Optional[str] = None,
) -> BlogCategory:
    """更新分类展示字段。slug 不可改（文章 category 列松散引用它）。"""
    category.name = name
    category.color = color
    category.description = description
    return category


async def delete_category(db: AsyncSession, category: BlogCategory) -> None:
    """删除分类。仍有文章引用时抛 ValueError（不做级联，避免产生孤儿分类）。"""
    count = await count_category_posts(db, category.slug)
    if count > 0:
        raise ValueError(f"该分类下还有 {count} 篇文章，请先调整文章分类")
    await db.delete(category)


async def list_tags(db: AsyncSession) -> list[BlogTagInfo]:
    """管理端标签列表：注册表全量 + 全部文章（含草稿）计数，孤儿 slug 兜底显示。"""
    rows = (await db.execute(select(BlogTag))).scalars().all()
    counts: Counter = Counter()
    for arr in (await db.execute(select(BlogPost.tags))).scalars().all():
        counts.update(arr)
    registered_slugs = {t.slug for t in rows}
    tags = [
        BlogTagInfo(slug=t.slug, name=t.name, color=t.color, count=counts.get(t.slug, 0))
        for t in rows
    ]
    tags.extend(
        BlogTagInfo(slug=s, name=s, color=None, count=counts[s])
        for s in sorted(set(counts) - registered_slugs)
    )
    tags.sort(key=lambda t: (-t.count, t.slug))
    return tags


async def create_tag(
    db: AsyncSession,
    *,
    slug: str,
    name: str,
    color: Optional[str] = None,
) -> BlogTag:
    """创建标签。slug 已存在抛 ValueError。"""
    if await db.get(BlogTag, slug) is not None:
        raise ValueError("标签别名已存在")
    tag = BlogTag(slug=slug, name=name, color=color)
    db.add(tag)
    return tag


async def update_tag(
    db: AsyncSession,
    tag: BlogTag,
    *,
    name: str,
    color: Optional[str] = None,
) -> BlogTag:
    """更新标签展示字段。slug 不可改（文章 tags 数组存 slug，改名零成本）。"""
    tag.name = name
    tag.color = color
    return tag


async def delete_tag(db: AsyncSession, tag: BlogTag) -> None:
    """删除标签：删注册表行 + array_remove 清理所有文章 tags 数组中的该 slug。"""
    await db.delete(tag)
    await db.execute(
        update(BlogPost)
        .where(BlogPost.tags.any(tag.slug))
        .values(tags=func.array_remove(BlogPost.tags, tag.slug))
    )
