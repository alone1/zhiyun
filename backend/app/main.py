"""
智云 (ZhiYun) FastAPI 应用入口
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.config import settings
from app.api.v1.router import api_v1_router
from app.core.database import engine
from app.core.redis import get_redis, redis_client
from app.schemas.common import ApiResponse

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # ── 启动时 ──
    # 预热数据库连接池
    async with engine.connect() as conn:
        await conn.close()
    # 预热 Redis 连接
    await get_redis()
    print(f"{settings.APP_NAME} v{settings.APP_VERSION} 启动中...")
    yield
    # ── 关闭时 ──
    await engine.dispose()
    if redis_client is not None:
        await redis_client.close()
    print("服务关闭")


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


# ── 统一响应信封：异常处理器 ──────────────────────────
# 所有错误响应统一为 { code, message, data: null }，code 镜像 HTTP 状态码

def _envelope_error(
    status_code: int,
    message: str,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    """构造错误响应信封：code 镜像 HTTP 状态码，data 为 null"""
    return JSONResponse(
        status_code=status_code,
        content=ApiResponse[None](code=status_code, message=message, data=None).model_dump(),
        headers=headers,
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """业务错误（401/409 等）→ 统一信封；保留 WWW-Authenticate 等响应头"""
    return _envelope_error(exc.status_code, str(exc.detail), headers=exc.headers)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """422 请求参数校验失败 → 统一信封，取第一条错误信息"""
    first = exc.errors()[0] if exc.errors() else {}
    field = ".".join(str(p) for p in first.get("loc", []) if p not in ("body", "query", "path"))
    msg = first.get("msg") or "请求参数不正确"
    message = f"请求参数不正确：{field} {msg}" if field else f"请求参数不正确：{msg}"
    return _envelope_error(status.HTTP_422_UNPROCESSABLE_CONTENT, message)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """未知异常 → 500 统一信封（记录完整堆栈，不向客户端泄露内部细节）"""
    logger.exception("未处理异常: %s %s", request.method, request.url.path)
    return _envelope_error(
        status.HTTP_500_INTERNAL_SERVER_ERROR,
        "服务器内部错误，请稍后重试",
    )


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
