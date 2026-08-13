"""
统一响应信封冒烟测试（不依赖数据库/Redis）

httpx ASGITransport 不执行 lifespan，因此 ping 与 422 校验场景
无需启动 PG/Redis 即可运行。
"""
from app.schemas.auth import RegisterResponse
from app.schemas.common import ApiResponse


async def test_ping_envelope(client):
    """ping 成功响应为标准信封"""
    res = await client.get("/api/v1/ping")
    assert res.status_code == 200
    body = res.json()
    assert body["code"] == 200
    assert body["message"] == "pong"
    assert body["data"]["version"] == "v1"


async def test_register_422_envelope(client):
    """参数校验失败返回 422 信封，data 为 null"""
    res = await client.post(
        "/api/v1/auth/register",
        json={"user_name": "ab", "password": "123"},
    )
    assert res.status_code == 422
    body = res.json()
    assert body["code"] == 422
    assert body["message"].startswith("请求参数不正确")
    assert body["data"] is None


def test_api_response_generic_model():
    """泛型信封的序列化往返"""
    api = ApiResponse[RegisterResponse](
        code=200,
        message="注册成功",
        data=RegisterResponse(
            id="x",
            user_name="test",
            create_time="2026-08-13T00:00:00Z",
        ),
    )
    dumped = api.model_dump()
    assert set(dumped.keys()) == {"code", "message", "data"}
    assert dumped["data"]["user_name"] == "test"
