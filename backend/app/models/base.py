"""
SQLAlchemy 声明式基类

所有 ORM 模型均继承自此 BaseModel，自动注册到 metadata 以便 Alembic 检测。
"""
from sqlalchemy.orm import DeclarativeBase


class BaseModel(DeclarativeBase):
    """SQLAlchemy 声明式基类"""
    pass
