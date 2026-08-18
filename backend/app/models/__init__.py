"""
SQLAlchemy ORM 模型

导入所有模型以便 Alembic 自动检测表结构变更。
"""
from app.models.base import BaseModel
from app.models.user import User
from app.models.blog import BlogPost, BlogCategory, BlogTag
from app.models.rbac import Role, Permission, RolePermission

__all__ = [
    "BaseModel",
    "User",
    "BlogPost",
    "BlogCategory",
    "BlogTag",
    "Role",
    "Permission",
    "RolePermission",
]
