"""
Alembic 迁移环境配置

TODO: Phase 2 - 配置异步数据库连接
"""
from logging.config import fileConfig
from alembic import context

# Alembic Config 对象
config = context.config

# 日志配置
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# TODO: Phase 2 - 导入所有 ORM 模型用于自动检测
# from app.models.base import BaseModel
# target_metadata = BaseModel.metadata
target_metadata = None


def run_migrations_offline() -> None:
    """离线模式：生成 SQL 脚本"""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """在线模式：直接连接数据库执行"""
    # TODO: Phase 2 - 异步引擎连接
    # connectable = create_async_engine(...)
    # with connectable.connect() as connection:
    #     context.configure(connection=connection, target_metadata=target_metadata)
    #     with context.begin_transaction():
    #         context.run_migrations()
    raise NotImplementedError("Phase 2 实现")


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
