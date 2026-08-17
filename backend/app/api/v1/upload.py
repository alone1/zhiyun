"""
图片上传路由（prefix=/upload，需要登录）

权限约定：与文章 CRUD 一致用 get_current_user（"登录即可发文"同权限，
分类/标签那种 require_admin 不适合上传）。

上传链路：前端 FormData → 本接口校验（类型/大小）→ asyncio.to_thread
包装同步 qiniu SDK 传七牛云 → 返回 {url: QINIU_DOMAIN + key}。
"""
import asyncio
import logging
import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from qiniu import Auth, put_data

from app.core.config import settings
from app.models.user import User
from app.schemas.common import ApiResponse
from app.schemas.upload import UploadImageData
from app.utils.deps import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/upload", tags=["上传"])

MAX_SIZE = 10 * 1024 * 1024  # 10MB

# content_type 为权威来源（filename 后缀仅兜底）；刻意不含 svg（可嵌脚本，XSS 风险）
CONTENT_TYPE_TO_EXT = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/bmp": "bmp",
}


def _build_key(content_type: str, filename: str) -> str:
    """生成 object key：blog/YYYYMMDD/uuid4hex.ext（uuid4 撞车概率可忽略）"""
    ext = CONTENT_TYPE_TO_EXT.get(content_type)
    if ext is None:
        # 兜底：从原始文件名取白名单后缀
        suffix = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
        if suffix in CONTENT_TYPE_TO_EXT.values():
            ext = suffix
        else:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                "仅支持 jpg/png/gif/webp/bmp 格式的图片",
            )
    day = datetime.now().strftime("%Y%m%d")
    return f"blog/{day}/{uuid.uuid4().hex}.{ext}"


def _upload_to_qiniu(key: str, data: bytes, mime: str):
    """同步阻塞上传（底层 requests），必须在线程池中调用。Auth 每次现建，开销可忽略。"""
    auth = Auth(settings.QINIU_ACCESS_KEY, settings.QINIU_SECRET_KEY)
    token = auth.upload_token(settings.QINIU_BUCKET_NAME, key)
    return put_data(token, key, data, mime_type=mime)


@router.post("/image", response_model=ApiResponse[UploadImageData], summary="上传图片到七牛云")
async def upload_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """上传单张图片，返回可访问 URL（md-editor-v3 onUploadImg 与封面图共用）"""
    if not settings.QINIU_ACCESS_KEY or not settings.QINIU_BUCKET_NAME:
        logger.error("七牛云未配置（QINIU_* 为空），请检查 backend/.env")
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "服务端未配置对象存储，请联系管理员")

    # 1. 类型校验（先拦截明显非图片）
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "只允许上传图片文件")

    # 2. 限额读取 + 大小校验（UploadFile 底层 >1MB 自动落盘，read(n) 最多读 n 字节）
    data = await file.read(MAX_SIZE + 1)
    if len(data) > MAX_SIZE:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "图片不能超过 10MB")
    if not data:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "图片内容为空")

    # 3. 生成 object key（不支持的格式在此抛 400）
    key = _build_key(file.content_type, file.filename or "")

    # 4. 线程池中同步上传（SDK 通常不抛异常，网络库例外仍兜底）
    try:
        ret, info = await asyncio.to_thread(_upload_to_qiniu, key, data, file.content_type)
    except Exception as exc:
        logger.exception("七牛上传异常 key=%s: %s", key, exc)
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "图片上传失败，请稍后重试")

    if ret is None or not info.ok():
        logger.error(
            "七牛上传失败 key=%s status=%s req_id=%s error=%s",
            key, info.status_code, info.req_id, info.error,
        )
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "图片上传失败，请稍后重试")

    # 5. 返回可访问 URL
    url = settings.QINIU_DOMAIN.rstrip("/") + "/" + key
    return ApiResponse[UploadImageData](code=200, message="成功", data=UploadImageData(url=url))
