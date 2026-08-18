"""
管理端 API 路由（prefix=/admin，全部需要登录）

端点：
- POST   /posts                    — 创建文章（任何登录用户，默认草稿）
- GET    /posts                    — 管理列表（admin 全量 / 作者仅自己，含草稿）
- GET    /posts/{post_id}          — 详情（作者本人或 admin）
- PUT    /posts/{post_id}          — 全量更新
- PATCH  /posts/{post_id}          — 部分更新（状态/精选/可见性快速切换）
- DELETE /posts/{post_id}          — 删除
- GET/POST  /categories            — 分类列表 / 创建（写=admin）
- PUT/DELETE /categories/{slug}    — 分类更新 / 删除（admin）
- GET/POST  /tags                  — 标签列表 / 创建（写=admin）
- PUT/DELETE /tags/{slug}          — 标签更新 / 删除（admin）

权限约定：改/删他人文章 → 403（管理端场景，与公开读面"404 不泄露存在性"策略区分）。
分类/标签 slug 为不可变主键，PUT 只改展示字段（文章松散引用 slug）。
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.blog import BlogCategory, BlogPost, BlogTag
from app.models.user import User
from app.schemas.admin import (
    AdminCategoryCreate,
    AdminCategoryUpdate,
    AdminPostCreate,
    AdminPostDetail,
    AdminPostPatch,
    AdminPostUpdate,
    AdminTagCreate,
    AdminTagUpdate,
)
from app.schemas.auth import MessageResponse
from app.schemas.blog import BlogCategoryInfo, BlogListData, BlogListItem, BlogTagInfo
from app.schemas.common import ApiResponse
from app.services import blog_service
from app.utils.deps import get_current_user, require_permission
from app.utils.permissions import can_edit_content, can_edit_post, is_admin

router = APIRouter(prefix="/admin", tags=["管理"])


async def _commit(db: AsyncSession) -> None:
    """写操作显式提交，并发唯一冲突映射 409。

    get_db 的 teardown commit 在响应发出之后才执行：客户端在 keep-alive
    连接上紧跟的下一请求，可能读到"前一个写尚未提交"的状态（冒烟测试
    实测复现）。写接口必须在返回响应前完成提交；并发竞态下唯一索引兜底，
    IntegrityError 转 409。
    """
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, detail="资源冲突，请稍后重试")


# ── 文章 ──────────────────────────────────────────────

@router.get("/posts", response_model=ApiResponse[BlogListData], summary="管理端文章列表")
async def list_admin_posts(
    page: int = Query(1, ge=1, description="页码（从 1 开始）"),
    page_size: int = Query(10, ge=1, le=50, description="每页条数"),
    status: Optional[str] = Query(None, pattern="^(published|draft)$", description="状态筛选"),
    visibility: Optional[str] = Query(None, pattern="^(public|private)$", description="可见性筛选"),
    category: Optional[str] = Query(None, max_length=50, description="分类 slug 筛选"),
    keyword: Optional[str] = Query(None, max_length=100, description="标题关键字"),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    管理端分页列表（含草稿/私密，按最近更新倒序）。

    - admin 看全部文章；普通作者仅自己的文章
    - status/visibility/category/keyword 均为可选筛选
    """
    items, total = await blog_service.admin_list_posts(
        db=db,
        page=page,
        page_size=page_size,
        status=status,
        visibility=visibility,
        category=category,
        keyword=keyword,
        current_user=current_user,
    )
    return ApiResponse[BlogListData](
        code=200,
        message="成功",
        data=BlogListData(items=items, total=total, page=page, page_size=page_size),
    )


@router.post(
    "/posts",
    response_model=ApiResponse[BlogListItem],
    status_code=status.HTTP_201_CREATED,
    summary="创建文章",
)
async def create_post(
    body: AdminPostCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("blog:create")),
):
    """
    创建文章（editor 及以上，author 为当前用户）。

    - 分类/标签必须已注册，否则 400；slug 已存在 409
    - 摘要/阅读时长缺省时由正文派生
    - 草稿锁定：非 admin 强制 status=draft（发布需 blog:publish），body 传 published 静默降级
    """
    try:
        await blog_service.validate_registry_refs(db, category=body.category, tags=body.tags)
    except ValueError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=str(e))

    # 草稿锁定：仅 admin（有 blog:publish）可创建即发布，其余角色静默降级为 draft；
    # featured 属 publish 级策展，非 admin 同样降级为 False
    if is_admin(current_user):
        status, featured = body.status, body.featured
    else:
        status, featured = "draft", False

    try:
        post = await blog_service.create_post(
            db=db,
            slug=body.slug,
            title=body.title,
            excerpt=body.excerpt,
            content=body.content,
            category=body.category,
            tags=body.tags,
            author_id=current_user.id,
            cover_image=body.cover_image,
            reading_time=body.reading_time,
            featured=featured,
            visibility=body.visibility,
            status=status,
        )
    except ValueError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(e))

    post.author = current_user  # 序列化需要作者信息；避免提交后再触发异步懒加载
    await _commit(db)

    category_names = await blog_service.load_category_names(db)
    return ApiResponse[BlogListItem](
        code=200,
        message="创建成功",
        data=blog_service.serialize_item(post, category_names),
    )


@router.get("/posts/{post_id}", response_model=ApiResponse[AdminPostDetail], summary="管理端文章详情")
async def get_admin_post(
    post_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    按 id 查询文章（含正文，编辑页回填用）。仅作者本人或 admin。
    """
    post = await blog_service.get_post_by_id(db, post_id)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="文章不存在")
    if not can_edit_post(post, current_user):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="无权操作该文章")
    category_names = await blog_service.load_category_names(db)
    item = blog_service.serialize_item(post, category_names)
    return ApiResponse[AdminPostDetail](
        code=200,
        message="成功",
        data=AdminPostDetail(**item.model_dump(), content=post.content),
    )


async def _apply_post_update(
    post: BlogPost,
    fields: dict,
    db: AsyncSession,
) -> None:
    """校验注册表引用后应用字段更新（category/tags 需按合并后的值校验）。"""
    category = fields.get("category", post.category)
    tags = fields.get("tags", post.tags)
    try:
        await blog_service.validate_registry_refs(db, category=category, tags=list(tags))
        await blog_service.update_post(db, post, fields)
    except ValueError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(e))


@router.put("/posts/{post_id}", response_model=ApiResponse[BlogListItem], summary="全量更新文章")
async def update_post(
    post_id: str,
    body: AdminPostUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """全量更新（编辑页提交完整表单）。仅作者本人或 admin；editor 受草稿锁定约束。"""
    post = await blog_service.get_post_by_id(db, post_id)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="文章不存在")
    if not can_edit_post(post, current_user):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="无权操作该文章")
    ok, reason = can_edit_content(post, current_user, body.model_dump())
    if not ok:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail=reason)

    await _apply_post_update(post, body.model_dump(), db)
    await _commit(db)

    category_names = await blog_service.load_category_names(db)
    return ApiResponse[BlogListItem](
        code=200,
        message="更新成功",
        data=blog_service.serialize_item(post, category_names),
    )


@router.patch("/posts/{post_id}", response_model=ApiResponse[BlogListItem], summary="部分更新文章")
async def patch_post(
    post_id: str,
    body: AdminPostPatch,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """部分更新（列表页快速切换状态/精选/可见性等）。仅作者本人或 admin；editor 受草稿锁定约束。"""
    post = await blog_service.get_post_by_id(db, post_id)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="文章不存在")
    if not can_edit_post(post, current_user):
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail="无权操作该文章")
    ok, reason = can_edit_content(post, current_user, body.model_dump(exclude_unset=True))
    if not ok:
        raise HTTPException(status.HTTP_403_FORBIDDEN, detail=reason)

    await _apply_post_update(post, body.model_dump(exclude_unset=True), db)
    await _commit(db)

    category_names = await blog_service.load_category_names(db)
    return ApiResponse[BlogListItem](
        code=200,
        message="更新成功",
        data=blog_service.serialize_item(post, category_names),
    )


@router.delete("/posts/{post_id}", response_model=ApiResponse[MessageResponse], summary="删除文章")
async def delete_post(
    post_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_permission("blog:delete")),
):
    """删除文章。仅 admin（blog:delete）。"""
    post = await blog_service.get_post_by_id(db, post_id)
    if post is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="文章不存在")

    await blog_service.delete_post(db, post)
    await _commit(db)
    return ApiResponse[MessageResponse](
        code=200,
        message="删除成功",
        data=MessageResponse(message="删除成功"),
    )


# ── 分类 ──────────────────────────────────────────────

@router.get("/categories", response_model=ApiResponse[list[BlogCategoryInfo]], summary="分类列表（管理端）")
async def list_categories(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """分类注册表全量 + 全部文章（含草稿）引用计数。登录用户可读（文章表单需要）。"""
    categories = await blog_service.list_categories(db)
    return ApiResponse[list[BlogCategoryInfo]](code=200, message="成功", data=categories)


@router.post(
    "/categories",
    response_model=ApiResponse[BlogCategoryInfo],
    status_code=status.HTTP_201_CREATED,
    summary="创建分类",
)
async def create_category(
    body: AdminCategoryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("blog:category:manage")),
):
    """创建分类（仅管理员）。slug 已存在 409。"""
    try:
        category = await blog_service.create_category(
            db=db,
            slug=body.slug,
            name=body.name,
            color=body.color,
            description=body.description,
        )
    except ValueError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(e))
    await _commit(db)
    return ApiResponse[BlogCategoryInfo](
        code=200,
        message="创建成功",
        data=BlogCategoryInfo(
            slug=category.slug,
            name=category.name,
            color=category.color,
            description=category.description,
            count=0,
        ),
    )


@router.put("/categories/{slug}", response_model=ApiResponse[BlogCategoryInfo], summary="更新分类")
async def update_category(
    slug: str,
    body: AdminCategoryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("blog:category:manage")),
):
    """更新分类展示字段（slug 不可改）。仅管理员。"""
    category = await db.get(BlogCategory, slug)
    if category is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="分类不存在")
    await blog_service.update_category(
        db,
        category,
        name=body.name,
        color=body.color,
        description=body.description,
    )
    await _commit(db)
    return ApiResponse[BlogCategoryInfo](
        code=200,
        message="更新成功",
        data=BlogCategoryInfo(
            slug=category.slug,
            name=category.name,
            color=category.color,
            description=category.description,
            count=await blog_service.count_category_posts(db, slug),
        ),
    )


@router.delete("/categories/{slug}", response_model=ApiResponse[MessageResponse], summary="删除分类")
async def delete_category(
    slug: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("blog:category:manage")),
):
    """删除分类（仅管理员）。仍有文章引用时 409，不做级联。"""
    category = await db.get(BlogCategory, slug)
    if category is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="分类不存在")
    try:
        await blog_service.delete_category(db, category)
    except ValueError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(e))
    await _commit(db)
    return ApiResponse[MessageResponse](
        code=200,
        message="删除成功",
        data=MessageResponse(message="删除成功"),
    )


# ── 标签 ──────────────────────────────────────────────

@router.get("/tags", response_model=ApiResponse[list[BlogTagInfo]], summary="标签列表（管理端）")
async def list_tags(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """标签注册表全量 + 全部文章（含草稿）计数。登录用户可读（文章表单需要）。"""
    tags = await blog_service.list_tags(db)
    return ApiResponse[list[BlogTagInfo]](code=200, message="成功", data=tags)


@router.post(
    "/tags",
    response_model=ApiResponse[BlogTagInfo],
    status_code=status.HTTP_201_CREATED,
    summary="创建标签",
)
async def create_tag(
    body: AdminTagCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("blog:tag:manage")),
):
    """创建标签（仅管理员）。slug 已存在 409。"""
    try:
        tag = await blog_service.create_tag(db=db, slug=body.slug, name=body.name, color=body.color)
    except ValueError as e:
        raise HTTPException(status.HTTP_409_CONFLICT, detail=str(e))
    await _commit(db)
    return ApiResponse[BlogTagInfo](
        code=200,
        message="创建成功",
        data=BlogTagInfo(slug=tag.slug, name=tag.name, color=tag.color, count=0),
    )


@router.put("/tags/{slug}", response_model=ApiResponse[BlogTagInfo], summary="更新标签")
async def update_tag(
    slug: str,
    body: AdminTagUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("blog:tag:manage")),
):
    """更新标签展示字段（slug 不可改）。仅管理员。"""
    tag = await db.get(BlogTag, slug)
    if tag is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="标签不存在")
    await blog_service.update_tag(db, tag, name=body.name, color=body.color)
    await _commit(db)
    count = (
        await db.execute(
            select(func.count(BlogPost.id)).where(BlogPost.tags.any(slug))
        )
    ).scalar_one()
    return ApiResponse[BlogTagInfo](
        code=200,
        message="更新成功",
        data=BlogTagInfo(slug=tag.slug, name=tag.name, color=tag.color, count=count),
    )


@router.delete("/tags/{slug}", response_model=ApiResponse[MessageResponse], summary="删除标签")
async def delete_tag(
    slug: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("blog:tag:manage")),
):
    """删除标签（仅管理员）。级联清理所有文章 tags 数组中的该 slug。"""
    tag = await db.get(BlogTag, slug)
    if tag is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="标签不存在")
    await blog_service.delete_tag(db, tag)
    await _commit(db)
    return ApiResponse[MessageResponse](
        code=200,
        message="删除成功",
        data=MessageResponse(message="删除成功"),
    )
