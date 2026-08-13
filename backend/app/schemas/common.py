"""
通用响应 Schema — 统一响应信封 { code, message, data }
"""
from typing import Generic, Optional, TypeVar

from pydantic import BaseModel

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """统一响应信封。

    - code=200 表示业务成功（即使 HTTP 状态码为 201，如注册）
    - 错误时 code 镜像 HTTP 状态码（401/409/422…），data 为 null
    """
    code: int = 200
    message: str = "成功"
    data: Optional[T] = None


class PingData(BaseModel):
    """ping 接口 data"""
    version: str = "v1"
