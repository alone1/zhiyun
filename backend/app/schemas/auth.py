"""
认证相关 Pydantic Schema — 请求体与响应体
"""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


# ── 注册 ──────────────────────────────────────────────

class RegisterRequest(BaseModel):
    """注册请求"""
    user_name: str = Field(
        ...,
        min_length=3,
        max_length=50,
        description="用户名",
    )
    password: str = Field(
        ...,
        min_length=6,
        max_length=128,
        description="密码",
    )
    phone: Optional[str] = Field(
        None,
        max_length=20,
        description="手机号",
    )
    email: Optional[str] = Field(
        None,
        max_length=255,
        description="邮箱",
    )


class RegisterResponse(BaseModel):
    """注册响应（不含密码哈希）"""
    id: str
    user_name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    create_time: datetime

    class Config:
        from_attributes = True


# ── 登录 ──────────────────────────────────────────────

class LoginRequest(BaseModel):
    """登录请求"""
    user_name: str = Field(..., description="用户名")
    password: str = Field(..., description="密码")


class TokenResponse(BaseModel):
    """Token 响应"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


# ── 刷新 ──────────────────────────────────────────────

class RefreshRequest(BaseModel):
    """刷新 Token 请求"""
    refresh_token: str = Field(..., description="当前 refresh token")


# ── 登出 ──────────────────────────────────────────────

class LogoutRequest(BaseModel):
    """登出请求"""
    refresh_token: str = Field(..., description="要撤销的 refresh token")


class MessageResponse(BaseModel):
    """通用消息响应"""
    message: str


# ── 当前用户 ──────────────────────────────────────────

class MeResponse(BaseModel):
    """当前用户信息（管理端登录态与角色渲染，permissions 为 RBAC 权限码）"""
    id: str
    user_name: str
    role: str
    role_name: str = ""  # 角色中文名（roles 表，前端角色标签直接使用）
    permissions: list[str] = []

    class Config:
        from_attributes = True
