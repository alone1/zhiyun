"""
RBAC 字典 API（prefix=/rbac）

端点：
- GET /rbac/meta — 权限字典 + 角色字典（公开，无鉴权；字典无敏感信息）

前端（vue-app rbac store / 权限标签）以此为权威来源，
后端权限强制仍在 require_permission + rbac_service。
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.common import ApiResponse
from app.schemas.rbac import RBACMetaData
from app.services import rbac_service

router = APIRouter(prefix="/rbac", tags=["RBAC"])


@router.get("/meta", response_model=ApiResponse[RBACMetaData], summary="RBAC 字典（权限码 + 角色）")
async def get_rbac_meta(db: AsyncSession = Depends(get_db)):
    """权限码与角色字典（公开接口，redis 缓存 rbac:meta）。"""
    permissions, roles = await rbac_service.get_rbac_meta(db)
    return ApiResponse[RBACMetaData](
        code=200,
        message="成功",
        data=RBACMetaData(permissions=permissions, roles=roles),
    )
