"""
数据库配置：SQLAlchemy 2.0 异步引擎 + 会话管理

TODO: Phase 2 - 实现完整的数据库连接
"""
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

from app.core.config import settings

# 异步引擎（Phase 2 启用）
# engine = create_async_engine(
#     settings.DATABASE_URL,
#     echo=settings.DEBUG,
#     pool_size=20,
#     max_overflow=10,
# )
#
# async_session_factory = async_sessionmaker(
#     engine,
#     class_=AsyncSession,
#     expire_on_commit=False,
# )


# async def get_db() -> AsyncSession:
#     """FastAPI 依赖注入：获取数据库会话"""
#     async with async_session_factory() as session:
#         try:
#             yield session
#             await session.commit()
#         except Exception:
#             await session.rollback()
#             raise
#         finally:
#             await session.close()
