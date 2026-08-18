"""
FastAPI 依赖注入工具

提供当前用户解析等常用依赖：
- get_current_user_payload：严格模式，返回 JWT payload
- get_current_user：严格模式，返回 User ORM 对象（未来 CRUD 用）
- get_optional_current_user：宽松模式，公开端点用，无效凭证视为匿名
- require_permission(perm)：权限码依赖工厂（RBAC，403 无权限）
- require_admin：管理员权限校验（仅分类/标签写端点使用，Phase 2 后弃用）
"""
from typing import Optional, Dict, Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User
from app.services import rbac_service

# Bearer Token 提取器
security_scheme = HTTPBearer(auto_error=False)


async def get_current_user_payload(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
) -> Dict[str, Any]:
    """
    从请求头 Authorization: Bearer <token> 中提取并验证 JWT，
    返回解码后的 payload。

    未提供 Token 或 Token 无效时返回 401。
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="未提供认证凭证",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_token(credentials.credentials)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token 无效或已过期",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # 确认是 access token
    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token 类型错误，需要 access token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return payload


async def get_current_user(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    严格模式：从 JWT payload 的 sub 加载当前用户 ORM 对象。

    401：无凭证 / Token 无效 / payload 无 sub / 用户行不存在（已被删除）。
    供需要登录态的端点使用（如未来管理端 CRUD）。
    """
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token 缺少用户标识",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user = await db.get(User, sub)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户不存在或已被删除",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


async def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """
    宽松模式：用于公开端点。无凭证或凭证无效一律视为匿名返回 None，绝不 401。

    公开内容始终可访问（本地存的过期 token 不影响浏览）；
    有效 Token 则附带用户信息（用于私密文章可见性判定）。
    """
    if credentials is None:
        return None
    payload = decode_token(credentials.credentials)
    if payload is None or payload.get("type") != "access":
        return None
    sub = payload.get("sub")
    if not sub:
        return None
    return await db.get(User, sub)


def require_permission(perm: str):
    """
    权限码依赖工厂（RBAC）：无指定权限码返回 403。

    用法：`current_user: User = Depends(require_permission("blog:create"))`
    权限经 rbac_service.get_user_permissions 解析（redis 缓存 + DB），
    动态分配角色后即时生效（权限不进 JWT）。
    """

    async def _checker(
        current_user: User = Depends(get_current_user),
        db: AsyncSession = Depends(get_db),
    ) -> User:
        permissions = await rbac_service.get_user_permissions(db, current_user)
        if perm not in permissions:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"缺少权限：{perm}",
            )
        return current_user

    return _checker


async def require_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """管理员权限依赖：非 admin 返回 403。"""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="需要管理员权限",
        )
    return current_user
