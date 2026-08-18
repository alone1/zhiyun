"""
API v1 路由聚合
"""
from fastapi import APIRouter

from app.api.v1.admin import router as admin_router
from app.api.v1.admin_users import router as admin_users_router
from app.api.v1.auth import router as auth_router
from app.api.v1.blog import router as blog_router
from app.api.v1.rbac import router as rbac_router
from app.api.v1.upload import router as upload_router
from app.schemas.common import ApiResponse, PingData

api_v1_router = APIRouter()

# 注册子路由
api_v1_router.include_router(auth_router, tags=["认证"])
api_v1_router.include_router(blog_router)
api_v1_router.include_router(rbac_router)
api_v1_router.include_router(admin_router)
api_v1_router.include_router(admin_users_router)
api_v1_router.include_router(upload_router)


@api_v1_router.get("/ping", response_model=ApiResponse[PingData], summary="API 可用性测试")
async def ping():
    """API 可用性测试"""
    return ApiResponse[PingData](code=200, message="pong", data=PingData(version="v1"))
