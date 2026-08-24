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

    # ---- 连接池（生产 2 worker × (5+5) 上限 20 连接；开发默认 20/10 不变）----
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10

    # ---- CORS ----
    CORS_ORIGINS: List[str] = [
        "http://localhost:3300",
        "http://localhost:3001",
        "http://localhost:3002",
    ]

    # ---- 七牛云 OSS ----
    # 密钥等敏感值不要硬编码在源码：本地开发写在 backend/.env
    # （uvicorn 在 backend/ 下启动时 pydantic-settings 自动加载，见 backend/.env.example）
    QINIU_ACCESS_KEY: str = ""
    QINIU_SECRET_KEY: str = ""
    QINIU_BUCKET_NAME: str = ""
    QINIU_DOMAIN: str = ""  # 例如 'http://your-cdn.com'，不保留末尾斜杠

    # ---- 种子脚本 ----
    # 仅首次创建 ZhiYun admin 账号时生效（scripts.seed_blog 读取），不会重置已有密码
    ZHIYUN_ADMIN_PASSWORD: str = ""

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


settings = Settings()
