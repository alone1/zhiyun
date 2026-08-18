"""
RBAC 字典 Schema — /rbac/meta 接口响应体

前端权限码中文名/角色名的权威来源（数据库驱动，前端不再镜像常量）。
"""
from pydantic import BaseModel


class RBACPermissionItem(BaseModel):
    """权限字典项（permissions 表）"""
    code: str
    name: str
    module: str


class RBACRoleItem(BaseModel):
    """角色字典项（roles 表）"""
    code: str
    name: str


class RBACMetaData(BaseModel):
    """RBAC 字典：permissions + roles"""
    permissions: list[RBACPermissionItem]
    roles: list[RBACRoleItem]
