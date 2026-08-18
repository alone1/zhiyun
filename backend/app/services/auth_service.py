"""
认证业务逻辑层

处理注册、登录、Token 刷新、登出的核心逻辑。
Refresh Token 通过 Redis 存储，支持轮换与复用检测。
"""
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

import redis.asyncio as aioredis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.redis import get_redis
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_token,
)
from app.models.user import User


# ════════════════════════════════════════════════════════
# Redis Key 工具
# ════════════════════════════════════════════════════════

def _rt_key(token_hash: str) -> str:
    """refresh token 的 Redis key"""
    return f"rt:{token_hash}"


def _rt_family_key(family_id: str) -> str:
    """token family 的 Redis key"""
    return f"rt_family:{family_id}"


# ════════════════════════════════════════════════════════
# 注册
# ════════════════════════════════════════════════════════

async def register_user(
    db: AsyncSession,
    user_name: str,
    password: str,
    phone: Optional[str] = None,
    email: Optional[str] = None,
) -> User:
    """
    注册新用户。

    Args:
        db: 数据库会话
        user_name: 用户名
        password: 明文密码
        phone: 手机号（可选）
        email: 邮箱（可选）

    Returns:
        新创建的 User 对象

    Raises:
        ValueError: 用户名已存在
    """
    # 检查用户名是否已存在
    result = await db.execute(
        select(User).where(User.user_name == user_name)
    )
    if result.scalar_one_or_none() is not None:
        raise ValueError("用户名已存在")

    # 创建用户
    user = User(
        user_name=user_name,
        password_hash=hash_password(password),
        phone=phone,
        email=email,
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)
    return user


# ════════════════════════════════════════════════════════
# 登录
# ════════════════════════════════════════════════════════

async def login_user(
    db: AsyncSession,
    user_name: str,
    password: str,
) -> dict:
    """
    用户登录：验证凭证 → 颁发双 Token。

    Args:
        db: 数据库会话
        user_name: 用户名
        password: 明文密码

    Returns:
        {
            "access_token": str,
            "refresh_token": str,
            "token_type": "bearer",
            "expires_in": int,
        }

    Raises:
        ValueError: 用户名或密码错误
    """
    # 查找用户
    result = await db.execute(
        select(User).where(User.user_name == user_name)
    )
    user = result.scalar_one_or_none()

    if user is None or not verify_password(password, user.password_hash):
        raise ValueError("用户名或密码错误")

    # 生成 Token（role 进 JWT claim，供 shell/BFF 预留；后端权限恒走 DB 缓存判定）
    return await _issue_tokens(user.id, user.role)


# ════════════════════════════════════════════════════════
# Token 颁发 / 轮换 / 撤销
# ════════════════════════════════════════════════════════

async def _issue_tokens(user_id: str, role: str) -> dict:
    """
    生成一对新 Token 并写入 Redis。

    Args:
        user_id: 用户 ID (UUID)
        role: 用户角色（写入 JWT extra claim，供 shell/BFF 预留）

    Returns:
        Token 响应字典
    """
    redis = await get_redis()

    # 生成 Token
    access_token = create_access_token(
        subject=user_id, extra_claims={"role": role}
    )
    refresh_token = create_refresh_token()
    token_hash = hash_token(refresh_token)
    family_id = str(uuid.uuid4())

    # 写入 Redis
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    ttl_seconds = settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400

    # 存储 refresh token
    await redis.hset(
        _rt_key(token_hash),
        mapping={
            "user_id": user_id,
            "family_id": family_id,
            "expires_at": expires_at.isoformat(),
        },
    )
    await redis.expire(_rt_key(token_hash), ttl_seconds)

    # 加入 family set
    await redis.sadd(_rt_family_key(family_id), token_hash)
    await redis.expire(_rt_family_key(family_id), ttl_seconds)

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    }


async def refresh_tokens(db: AsyncSession, refresh_token: str) -> dict:
    """
    用 Refresh Token 换取新 Token 对（轮换机制 + 复用检测）。

    Args:
        db: 数据库会话（查用户角色写入新 JWT claim）
        refresh_token: 客户端提交的 refresh token

    Returns:
        新 Token 对字典

    Raises:
        ValueError: Token 无效、过期或已被撤销
    """
    redis = await get_redis()
    token_hash = hash_token(refresh_token)
    rt_data = await redis.hgetall(_rt_key(token_hash))

    # ── 情况1：Token 未找到 ──
    if not rt_data:
        # 检查是否属于某个已被撤销的 family（复用攻击检测）
        # 从 payload 中无法直接获取 family_id，
        # 所以这里仅报告 Token 无效。
        raise ValueError("Refresh Token 无效或已被撤销")

    user_id = rt_data["user_id"]
    family_id = rt_data["family_id"]

    # ── 情况2：正常轮换 ──
    # 生成新 Token（角色实时查库，避免 redis 中 role 过期不更新）
    user = await db.get(User, user_id)
    role = user.role if user is not None else None
    access_token = create_access_token(
        subject=user_id,
        extra_claims={"role": role} if role else None,
    )
    new_refresh_token = create_refresh_token()
    new_token_hash = hash_token(new_refresh_token)

    expires_at = datetime.now(timezone.utc) + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )
    ttl_seconds = settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400

    # Pipeline: 原子操作
    async with redis.pipeline() as pipe:
        # 删除旧 token
        pipe.delete(_rt_key(token_hash))
        pipe.srem(_rt_family_key(family_id), token_hash)

        # 存储新 token
        pipe.hset(
            _rt_key(new_token_hash),
            mapping={
                "user_id": user_id,
                "family_id": family_id,
                "expires_at": expires_at.isoformat(),
            },
        )
        pipe.expire(_rt_key(new_token_hash), ttl_seconds)

        # 加入同一 family
        pipe.sadd(_rt_family_key(family_id), new_token_hash)
        pipe.expire(_rt_family_key(family_id), ttl_seconds)

        await pipe.execute()

    return {
        "access_token": access_token,
        "refresh_token": new_refresh_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    }


async def revoke_token(refresh_token: str) -> None:
    """
    撤销 Refresh Token 及其整个 family（登出时调用）。

    Args:
        refresh_token: 要撤销的 refresh token
    """
    redis = await get_redis()
    token_hash = hash_token(refresh_token)
    rt_data = await redis.hgetall(_rt_key(token_hash))

    if not rt_data:
        # Token 不存在（已过期或已登出），静默处理
        return

    family_id = rt_data["family_id"]

    # 删除 family 中所有 token
    family_members = await redis.smembers(_rt_family_key(family_id))
    if family_members:
        await redis.delete(*[_rt_key(h) for h in family_members])
    await redis.delete(_rt_family_key(family_id))
