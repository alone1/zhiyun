"""
RBAC 权限 ORM 模型 — roles / permissions / role_permissions 表

users.role 字符串列的值即 roles.code（松散引用，不加 FK——存量有 'user'
自由值，加约束会导致迁移失败；未知角色按空权限集兜底）。
"""
from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class Role(BaseModel):
    """角色表：code 为 PK（users.role 存该值）"""

    __tablename__ = "roles"

    code: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class Permission(BaseModel):
    """权限表：resource:action 格式的权限码"""

    __tablename__ = "permissions"

    code: Mapped[str] = mapped_column(String(50), primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    module: Mapped[str] = mapped_column(String(20), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class RolePermission(BaseModel):
    """角色-权限关联表：复合主键，级联删除"""

    __tablename__ = "role_permissions"

    role_code: Mapped[str] = mapped_column(
        String(20),
        ForeignKey("roles.code", ondelete="CASCADE"),
        primary_key=True,
    )
    permission_code: Mapped[str] = mapped_column(
        String(50),
        ForeignKey("permissions.code", ondelete="CASCADE"),
        primary_key=True,
    )
