"""
用户管理业务逻辑层（RBAC 动态分配角色）
"""
from typing import Optional

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rbac import VALID_ROLES
from app.models.rbac import Role
from app.models.user import User
from app.services import rbac_service


async def list_users(
    db: AsyncSession,
    *,
    page: int,
    page_size: int,
    keyword: Optional[str] = None,
) -> tuple[list[User], int]:
    """用户分页（用户名模糊搜索，注册时间倒序）。返回 (items, total)。"""
    conds = []
    if keyword:
        conds.append(User.user_name.ilike(f"%{keyword}%"))

    total = (
        await db.execute(select(func.count(User.id)).where(*conds))
    ).scalar_one()

    stmt = (
        select(User)
        .where(*conds)
        .order_by(User.create_time.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    users = (await db.execute(stmt)).scalars().all()
    return list(users), total


async def update_user_role(
    db: AsyncSession,
    user: User,
    new_role: str,
) -> User:
    """
    更新用户角色（动态分配，失效缓存后权限即时生效）。

    Raises:
        ValueError: 角色不在 VALID_ROLES 或 roles 表无此记录
    """
    if new_role not in VALID_ROLES:
        raise ValueError(f"无效的角色：{new_role}")
    role = await db.get(Role, new_role)
    if role is None:
        raise ValueError(f"角色不存在：{new_role}")
    await rbac_service.set_user_role(db, user, new_role)
    return user
