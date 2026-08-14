"""
博客 API 路由

端点：
- GET /blog          — 分页列表（category/tag 筛选，可见性按当前用户）
- GET /blog/meta     — 元信息聚合（分类/标签/最新/统计，首页只调用一次）
- GET /blog/archive  — 归档数据（归档页按需调用）
- GET /blog/{slug}   — 文章详情（含相关推荐）

注意：/meta、/archive 必须声明在 /{slug} 之前，否则会被当作 slug 捕获。
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.blog import BlogArchiveYear, BlogDetail, BlogListData, BlogMeta
from app.schemas.common import ApiResponse
from app.services import blog_service
from app.utils.deps import get_optional_current_user
from app.utils.permissions import can_edit_post

router = APIRouter(prefix="/blog", tags=["博客"])


@router.get("", response_model=ApiResponse[BlogListData], summary="博客文章列表")
async def list_blog(
    page: int = Query(1, ge=1, description="页码（从 1 开始）"),
    page_size: int = Query(6, ge=1, le=50, description="每页条数"),
    category: Optional[str] = Query(None, max_length=50, description="分类 slug 筛选"),
    tag: Optional[str] = Query(None, max_length=50, description="标签 slug 筛选"),
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    分页查询已发布文章（按发布时间倒序）。

    - 公开文章所有人可见；私密文章仅作者本人与管理员可见
    - 列表不含正文 content，正文见 GET /blog/{slug}
    """
    items, total = await blog_service.list_posts(
        db=db,
        page=page,
        page_size=page_size,
        category=category,
        tag=tag,
        current_user=current_user,
    )
    return ApiResponse[BlogListData](
        code=200,
        message="成功",
        data=BlogListData(items=items, total=total, page=page, page_size=page_size),
    )


@router.get("/meta", response_model=ApiResponse[BlogMeta], summary="博客元信息（分类/标签/最新/统计）")
async def blog_meta(
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    侧边栏 / 首页统计的聚合数据（不含列表内容）。

    - 分类/标签返回注册表全量（含 0 篇项），计数为实时统计
    - 所有统计遵守可见性规则：私密文章仅作者与管理员计入
    """
    meta = await blog_service.get_meta(db=db, current_user=current_user)
    return ApiResponse[BlogMeta](code=200, message="成功", data=meta)


@router.get("/archive", response_model=ApiResponse[list[BlogArchiveYear]], summary="博客归档")
async def blog_archive(
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    归档数据：按年分组（年降序，年内按发布时间倒序）。

    遵守可见性规则：私密文章仅作者与管理员计入。
    """
    archive = await blog_service.get_archive(db=db, current_user=current_user)
    return ApiResponse[list[BlogArchiveYear]](code=200, message="成功", data=archive)


@router.get("/{slug}", response_model=ApiResponse[BlogDetail], summary="博客文章详情")
async def blog_detail(
    slug: str,
    db: AsyncSession = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    按 slug 查询文章详情（含正文与相关推荐）。

    - 不存在 → 404；草稿对非作者/管理员同样 404（不泄露存在性）
    - 私密文章（private）对非作者/管理员 → 403
    """
    post = await blog_service.get_post_by_slug(db, slug)
    if post is None or (post.status != "published" and not can_edit_post(post, current_user)):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="文章不存在",
        )
    if post.visibility == "private" and not can_edit_post(post, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="无权查看该文章",
        )
    detail = await blog_service.get_post_detail(db, post, current_user)
    return ApiResponse[BlogDetail](code=200, message="成功", data=detail)
