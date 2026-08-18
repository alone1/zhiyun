"""
RBAC 权限服务

用户权限解析链路：admin 兜底超管 → redis 两级缓存 → DB。
- 用户级缓存 rbac:user:{id}（TTL 300s）：分配角色后 DEL 立即生效
- 角色级缓存 rbac:role:{code}（TTL 3600s）：角色映射近乎静态
权限不进 JWT，动态分配无 token 生命周期问题。
字典接口（/rbac/meta）单独缓存 rbac:meta，种子/配置变更后 DEL。
"""
import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.rbac import ALL_PERMISSIONS
from app.core.redis import get_redis
from app.models.rbac import Permission, Role, RolePermission
from app.models.user import User

USER_CACHE_TTL = 300  # 用户级权限缓存（秒）
ROLE_CACHE_TTL = 3600  # 角色级权限缓存（秒）
META_CACHE_TTL = 3600  # 字典缓存（秒）


def _user_key(user_id: str) -> str:
    """用户权限缓存的 redis key"""
    return f"rbac:user:{user_id}"


def _role_key(role_code: str) -> str:
    """角色权限缓存的 redis key"""
    return f"rbac:role:{role_code}"


def _meta_key() -> str:
    """RBAC 字典缓存的 redis key"""
    return "rbac:meta"


async def get_role_permissions(db: AsyncSession, role_code: str) -> list[str]:
    """角色 → 权限码列表（角色级缓存）。未知角色返回空列表。"""
    redis = await get_redis()
    key = _role_key(role_code)

    cached = await redis.get(key)
    if cached is not None:
        return json.loads(cached)

    result = await db.execute(
        select(RolePermission.permission_code).where(
            RolePermission.role_code == role_code
        )
    )
    perms = [row[0] for row in result.all()]
    await redis.set(key, json.dumps(perms), ex=ROLE_CACHE_TTL)
    return perms


async def get_user_permissions(db: AsyncSession, user: User | None) -> set[str]:
    """用户 → 权限码集合（用户级缓存；admin 兜底返回全集，不走 DB/缓存）。"""
    if user is None:
        return set()
    if user.role == "admin":
        return set(ALL_PERMISSIONS)

    redis = await get_redis()
    key = _user_key(user.id)

    cached = await redis.get(key)
    if cached is not None:
        return set(json.loads(cached))

    perms = await get_role_permissions(db, user.role)
    await redis.set(key, json.dumps(perms), ex=USER_CACHE_TTL)
    return set(perms)


async def invalidate_user_cache(user_id: str) -> None:
    """角色分配/变更后立即失效用户级缓存。"""
    redis = await get_redis()
    await redis.delete(_user_key(user_id))


async def set_user_role(db: AsyncSession, user: User, new_role: str) -> None:
    """更新用户角色并失效其缓存（提交由调用方显式 commit）。"""
    user.role = new_role
    db.add(user)
    await db.flush()
    await invalidate_user_cache(user.id)


async def get_rbac_meta(
    db: AsyncSession,
) -> tuple[list[dict], list[dict]]:
    """
    RBAC 字典：permissions 全量 + roles 全量（redis 缓存 rbac:meta）。

    Returns:
        (permissions: [{code, name, module}], roles: [{code, name}])
    """
    redis = await get_redis()
    key = _meta_key()

    cached = await redis.get(key)
    if cached is not None:
        data = json.loads(cached)
        return data["permissions"], data["roles"]

    permissions = (
        await db.execute(
            select(Permission.code, Permission.name, Permission.module).order_by(Permission.code)
        )
    ).all()
    roles = (
        await db.execute(select(Role.code, Role.name).order_by(Role.code))
    ).all()

    data = {
        "permissions": [
            {"code": p.code, "name": p.name, "module": p.module} for p in permissions
        ],
        "roles": [{"code": r.code, "name": r.name} for r in roles],
    }
    await redis.set(key, json.dumps(data), ex=META_CACHE_TTL)
    return data["permissions"], data["roles"]


async def invalidate_meta_cache() -> None:
    """字典变更（种子/未来角色权限配置接口）后立即失效 rbac:meta。"""
    redis = await get_redis()
    await redis.delete(_meta_key())
