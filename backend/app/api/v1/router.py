"""
API v1 路由聚合

TODO: Phase 2 - 注册各模块路由
"""
from fastapi import APIRouter

api_v1_router = APIRouter()

# TODO: Phase 2 - 注册子路由
# from app.api.v1.auth import router as auth_router
# from app.api.v1.users import router as users_router
# from app.api.v1.blog import router as blog_router
# from app.api.v1.projects import router as projects_router
# from app.api.v1.admin import router as admin_router
#
# api_v1_router.include_router(auth_router, prefix="/auth", tags=["认证"])
# api_v1_router.include_router(users_router, prefix="/users", tags=["用户"])
# api_v1_router.include_router(blog_router, prefix="/blog", tags=["博客"])
# api_v1_router.include_router(projects_router, prefix="/projects", tags=["项目"])
# api_v1_router.include_router(admin_router, prefix="/admin", tags=["管理"])


@api_v1_router.get("/ping")
async def ping():
    """API 可用性测试"""
    return {"message": "pong", "version": "v1"}
