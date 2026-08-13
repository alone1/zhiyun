"""
用户相关 Pydantic Schema
"""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class UserResponse(BaseModel):
    """用户响应（不含密码哈希）"""
    id: str
    user_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    create_time: datetime

    class Config:
        from_attributes = True
