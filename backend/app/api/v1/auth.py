"""
认证 API 路由

端点：
- POST /register   — 注册
- POST /login      — 登录
- POST /refresh    — 刷新 Token
- POST /logout     — 登出
- GET  /me         — 当前用户信息（管理端角色渲染）
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.rbac import Role
from app.models.user import User
from app.schemas.auth import (
    RegisterRequest,
    RegisterResponse,
    LoginRequest,
    TokenResponse,
    RefreshRequest,
    LogoutRequest,
    MeResponse,
    MessageResponse,
)
from app.schemas.common import ApiResponse
from app.services import auth_service, rbac_service
from app.utils.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["认证"])


# ── 注册 ──────────────────────────────────────────────

@router.post(
    "/register",
    response_model=ApiResponse[RegisterResponse],
    status_code=status.HTTP_201_CREATED,
    summary="用户注册",
)
async def register(
    body: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    注册新用户。

    - **user_name**: 用户名（3-50 字符，唯一）
    - **password**: 密码（6-128 字符）
    - **phone**: 手机号（可选）
    - **email**: 邮箱（可选）
    """
    try:
        user = await auth_service.register_user(
            db=db,
            user_name=body.user_name,
            password=body.password,
            phone=body.phone,
            email=body.email,
        )
        return ApiResponse[RegisterResponse](
            code=200,
            message="注册成功",
            data=RegisterResponse.model_validate(user),
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e),
        )


# ── 登录 ──────────────────────────────────────────────

@router.post(
    "/login",
    response_model=ApiResponse[TokenResponse],
    summary="用户登录",
)
async def login(
    body: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    使用用户名和密码登录，返回 Access Token 和 Refresh Token。

    - **user_name**: 用户名
    - **password**: 密码
    """
    try:
        result = await auth_service.login_user(
            db=db,
            user_name=body.user_name,
            password=body.password,
        )
        return ApiResponse[TokenResponse](
            code=200,
            message="登录成功",
            data=TokenResponse.model_validate(result),
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )


# ── 刷新 Token ────────────────────────────────────────

@router.post(
    "/refresh",
    response_model=ApiResponse[TokenResponse],
    summary="刷新 Token",
)
async def refresh(
    body: RefreshRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    使用 Refresh Token 换取新的 Access Token 和 Refresh Token。

    旧 Refresh Token 立即失效（轮换机制）。
    若检测到已失效 Token 被重复使用，将撤销整个 Token 族。

    - **refresh_token**: 当前有效的 refresh token
    """
    try:
        result = await auth_service.refresh_tokens(db, body.refresh_token)
        return ApiResponse[TokenResponse](
            code=200,
            message="Token 刷新成功",
            data=TokenResponse.model_validate(result),
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )


# ── 登出 ──────────────────────────────────────────────

@router.post(
    "/logout",
    response_model=ApiResponse[MessageResponse],
    summary="用户登出",
)
async def logout(body: LogoutRequest):
    """
    登出并撤销 Refresh Token 及其关联的所有 Token。

    - **refresh_token**: 要撤销的 refresh token
    """
    await auth_service.revoke_token(body.refresh_token)
    return ApiResponse[MessageResponse](
        code=200,
        message="已成功登出",
        data=MessageResponse(message="已成功登出"),
    )


# ── 当前用户 ──────────────────────────────────────────

@router.get(
    "/me",
    response_model=ApiResponse[MeResponse],
    summary="当前用户信息",
)
async def me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    返回当前登录用户的基本信息（id / user_name / role / role_name / permissions）。

    管理端用 role + permissions 渲染菜单、路由守卫与按钮级权限；
    role_name 为角色中文名（roles 表，前端角色标签直接使用）。
    """
    permissions = sorted(await rbac_service.get_user_permissions(db, current_user))
    role_row = await db.get(Role, current_user.role)
    return ApiResponse[MeResponse](
        code=200,
        message="成功",
        data=MeResponse(
            id=current_user.id,
            user_name=current_user.user_name,
            role=current_user.role,
            role_name=role_row.name if role_row else current_user.role,
            permissions=permissions,
        ),
    )
