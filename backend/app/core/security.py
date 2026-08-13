"""
安全模块：JWT Token 生成与验证、密码哈希

- create_access_token() / create_refresh_token()
- decode_token()
- hash_password() / verify_password()
- Token 轮换与复用检测
"""
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any

from jose import jwt
from passlib.context import CryptContext

from app.core.config import settings

# 密码哈希上下文
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """对密码进行 bcrypt 哈希"""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """验证密码与哈希是否匹配"""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(
    subject: str,
    extra_claims: Optional[Dict[str, Any]] = None,
) -> str:
    """
    创建 Access Token (JWT)

    Args:
        subject: 用户标识 (user uuid)
        extra_claims: 额外 claims (role, permissions, etc.)

    Returns:
        JWT 字符串
    """
    now = datetime.now(timezone.utc)
    payload = {
        "sub": subject,
        "iat": now,
        "exp": now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
        "type": "access",
    }
    if extra_claims:
        payload.update(extra_claims)

    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> Optional[Dict[str, Any]]:
    """
    解码并验证 JWT Token

    Returns:
        解码后的 payload，验证失败返回 None
    """
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        return payload
    except jwt.JWTError:
        return None


def create_refresh_token() -> str:
    """
    创建不透明 Refresh Token（随机字符串）

    Returns:
        hex 编码的随机字符串（长度 = REFRESH_TOKEN_BYTES * 2）
    """
    return secrets.token_hex(settings.REFRESH_TOKEN_BYTES)


def hash_token(token: str) -> str:
    """
    对 token 进行 SHA256 哈希（用于 Redis 安全存储）

    Args:
        token: 原始 token 字符串

    Returns:
        SHA256 十六进制哈希值
    """
    return hashlib.sha256(token.encode()).hexdigest()
