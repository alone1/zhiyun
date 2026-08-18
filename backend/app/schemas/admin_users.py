"""
管理端用户管理 Schema — /admin/users 接口的请求体与响应体
"""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class AdminUserItem(BaseModel):
    """用户列表项（不含密码哈希）"""
    id: str
    user_name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    role: str
    permissions: list[str] = []
    create_time: datetime


class AdminUserListData(BaseModel):
    """用户分页信封"""
    items: list[AdminUserItem]
    total: int
    page: int
    page_size: int


class AdminUserRoleUpdate(BaseModel):
    """分配角色请求"""
    role: str = Field(..., min_length=1, max_length=20, description="目标角色 code（viewer/editor/admin）")
