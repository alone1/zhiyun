"""
智云 (ZhiYun) FastAPI 应用入口

TODO: Phase 2 - 实现完整功能
- 数据库连接管理
- CORS 中间件
- 路由注册
- 异常处理
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1.router import api_v1_router
from app.core.database import get_db
from app.core.redis import get_redis

@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时
    # TODO: Phase 2 - 初始化数据库连接池、Redis 连接
    await get_db()  # 确保数据库连接可用
    await get_redis()  # 确保 Redis 连接可用
    print(f"🚀 {settings.APP_NAME} v{settings.APP_VERSION} 启动中...")
    yield
    # 关闭时
    # TODO: Phase 2 - 关闭数据库连接池、Redis 连接
    await get_db().close()  # 关闭数据库连接
    await get_redis().close()  # 关闭 Redis 连接
    print("👋 服务关闭")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="智云个人作品集后端 API 服务",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(api_v1_router, prefix="/api/v1")


@app.get("/")
async def root():
    """健康检查端点"""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {"status": "healthy"}
