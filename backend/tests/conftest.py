"""
Pytest 配置与 Fixtures

TODO: Phase 2 - 实现测试 fixtures
- async test client
- test database session
- test user factory
"""
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client():
    """异步 HTTP 测试客户端"""
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://test",
    ) as ac:
        yield ac
