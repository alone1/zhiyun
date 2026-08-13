"""
应用配置（基于 pydantic-settings）

环境变量从 .env 文件加载，优先级：环境变量 > .env 文件 > 默认值
"""
from typing import List
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """应用配置"""

    # ---- 应用 ----
    APP_NAME: str = "智云 ZhiYun API"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = True

    # ---- 数据库 ----
    DATABASE_URL: str = "postgresql+asyncpg://zhiyun:password@localhost:5433/zhiyun"

    # ---- Redis ----
    REDIS_URL: str = "redis://localhost:6379/0"
    REDIS_PASSWORD: str = ""

    # ---- JWT ----
    JWT_SECRET_KEY: str = "dev-secret-change-in-production-min-32-chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    REFRESH_TOKEN_BYTES: int = 32  # refresh token 随机字节数

    # ---- CORS ----
    CORS_ORIGINS: List[str] = [
        "http://localhost:3300",
        "http://localhost:3001",
        "http://localhost:3002",
    ]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


settings = Settings()
