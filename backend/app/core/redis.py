"""
Redis 连接管理

TODO: Phase 2 - 实现 Redis 连接池与缓存管理
- Token 黑名单
- 会话缓存
- 速率限制
"""
# import redis.asyncio as aioredis
# from app.core.config import settings
#
# redis_client: aioredis.Redis | None = None
#
# async def get_redis() -> aioredis.Redis:
#     global redis_client
#     if redis_client is None:
#         redis_client = aioredis.from_url(
#             settings.REDIS_URL,
#             password=settings.REDIS_PASSWORD or None,
#             encoding="utf-8",
#             decode_responses=True,
#         )
#     return redis_client
