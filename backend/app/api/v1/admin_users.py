"""
管理端用户管理 API（prefix=/admin/users）

端点：
- GET   /admin/users        — 用户分页列表（user:read）
- PATCH /admin/users/{id}   — 分配角色（user:update:role，不能修改自己）

权限均为 RBAC 权限码依赖（admin 默认持有）。
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.user import User
from app.schemas.admin_users import AdminUserItem, AdminUserListData, AdminUserRoleUpdate
from app.schemas.common import ApiResponse
from app.services import rbac_service, user_service
from app.utils.deps import require_permission

router = APIRouter(prefix="/admin/users", tags=["管理"])


async def _commit(db: AsyncSession) -> None:
    """写操作显式提交（get_db teardown commit 在响应之后才执行，见 admin.py 同款）。"""
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, detail="资源冲突，请稍后重试")


async def _serialize(db: AsyncSession, user: User) -> AdminUserItem:
    """User ORM → AdminUserItem（附带 RBAC 权限码列表）。"""
    permissions = sorted(await rbac_service.get_user_permissions(db, user))
    return AdminUserItem(
        id=user.id,
        user_name=user.user_name,
        email=user.email,
        phone=user.phone,
        role=user.role,
        permissions=permissions,
        create_time=user.create_time,
    )


@router.get("", response_model=ApiResponse[AdminUserListData], summary="用户列表")
async def list_admin_users(
    page: int = Query(1, ge=1, description="页码（从 1 开始）"),
    page_size: int = Query(10, ge=1, le=50, description="每页条数"),
    keyword: Optional[str] = Query(None, max_length=50, description="用户名关键字"),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_permission("user:read")),
):
    """用户分页列表（user:read）。"""
    items, total = await user_service.list_users(
        db=db, page=page, page_size=page_size, keyword=keyword
    )
    data_items = [await _serialize(db, u) for u in items]
    return ApiResponse[AdminUserListData](
        code=200,
        message="成功",
        data=AdminUserListData(items=data_items, total=total, page=page, page_size=page_size),
    )


@router.patch("/{user_id}", response_model=ApiResponse[AdminUserItem], summary="分配用户角色")
async def update_user_role(
    user_id: str,
    body: AdminUserRoleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_permission("user:update:role")),
):
    """
    分配角色（user:update:role）。

    - 不能修改自己的角色（防锁死）
    - 更新后失效用户权限缓存，目标用户旧 token 立即获得新权限
    """
    if user_id == current_user.id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="不能修改自己的角色")
    target = await db.get(User, user_id)
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="用户不存在")

    try:
        await user_service.update_user_role(db, target, body.role)
    except ValueError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail=str(e))
    await _commit(db)

    return ApiResponse[AdminUserItem](
        code=200,
        message="角色更新成功",
        data=await _serialize(db, target),
    )
