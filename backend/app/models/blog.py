"""
Blog ORM 模型 — blog_posts / blog_categories / blog_tags 表
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import String, Text, Integer, Boolean, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel
from app.models.user import User


class BlogCategory(BaseModel):
    """
    博客分类注册表（元数据：名称/颜色/描述）

    文章 category 列存分类 slug 松散引用（无 FK），
    分类由管理端维护，改名只需更新本表 name。
    """

    __tablename__ = "blog_categories"

    slug: Mapped[str] = mapped_column(String(50), primary_key=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    color: Mapped[str | None] = mapped_column(String(20), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)


class BlogTag(BaseModel):
    """
    博客标签注册表（元数据：展示名/颜色）

    文章 tags 数组存标签 slug 松散引用（无 FK），
    标签云由注册表全量 + 实时计数构成，管理端维护。
    """

    __tablename__ = "blog_tags"

    slug: Mapped[str] = mapped_column(String(50), primary_key=True)
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    color: Mapped[str | None] = mapped_column(String(20), nullable=True)


class BlogPost(BaseModel):
    """
    博客文章表

    字段：
    - visibility: public | private（私密文章仅作者与管理员可见）
    - status: published | draft（草稿状态为管理端预留）
    - category / tags: 存分类/标签注册表的 slug，松散引用
    """

    __tablename__ = "blog_posts"

    id: Mapped[str] = mapped_column(
        String(36),
        primary_key=True,
        default=lambda: str(uuid.uuid4()),
    )
    slug: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        unique=True,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    excerpt: Mapped[str] = mapped_column(Text, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    cover_image: Mapped[str | None] = mapped_column(String(500), nullable=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    tags: Mapped[list[str]] = mapped_column(
        ARRAY(String(50)),
        nullable=False,
        default=list,
        server_default="{}",
    )
    visibility: Mapped[str] = mapped_column(
        String(10),
        nullable=False,
        default="public",
        server_default="public",
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="published",
        server_default="published",
    )
    author_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    published_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        onupdate=lambda: datetime.now(timezone.utc),
    )
    reading_time: Mapped[int | None] = mapped_column(Integer, nullable=True)
    featured: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default="false",
    )

    # 异步 SQLAlchemy 下禁用懒加载，joined 保证列表查询一次联出作者
    author: Mapped["User"] = relationship("User", lazy="joined")

    def __repr__(self) -> str:
        return f"<BlogPost(id={self.id}, slug={self.slug})>"
