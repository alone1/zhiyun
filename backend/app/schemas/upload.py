"""上传相关响应 Schema"""
from pydantic import BaseModel


class UploadImageData(BaseModel):
    """图片上传结果"""

    url: str  # 完整可访问 URL（QINIU_DOMAIN + object key）
