"""创建 blog 三表并为 users 增加 role 列

Revision ID: 002
Revises: 001
Create Date: 2026-08-14
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # users 增加 role 列（默认 user；自由字符串，未来可扩展 editor 等值）
    op.add_column(
        "users",
        sa.Column("role", sa.String(20), nullable=False, server_default="user"),
    )

    # 分类注册表（文章 category 列存 slug 松散引用，无 FK）
    op.create_table(
        "blog_categories",
        sa.Column("slug", sa.String(50), primary_key=True),
        sa.Column("name", sa.String(50), nullable=False),
        sa.Column("color", sa.String(20), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
    )

    # 标签注册表（文章 tags 数组存 slug 松散引用，无 FK）
    op.create_table(
        "blog_tags",
        sa.Column("slug", sa.String(50), primary_key=True),
        sa.Column("name", sa.String(50), nullable=False),
        sa.Column("color", sa.String(20), nullable=True),
    )

    op.create_table(
        "blog_posts",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("slug", sa.String(200), nullable=False),
        sa.Column("title", sa.String(255), nullable=False),
        sa.Column("excerpt", sa.Text(), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("cover_image", sa.String(500), nullable=True),
        sa.Column("category", sa.String(50), nullable=False),
        sa.Column(
            "tags",
            postgresql.ARRAY(sa.String(50)),
            nullable=False,
            server_default="{}",
        ),
        sa.Column("visibility", sa.String(10), nullable=False, server_default="public"),
        sa.Column("status", sa.String(20), nullable=False, server_default="published"),
        sa.Column("author_id", sa.String(36), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("reading_time", sa.Integer(), nullable=True),
        sa.Column("featured", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.CheckConstraint("visibility IN ('public', 'private')", name="ck_blog_posts_visibility"),
        sa.CheckConstraint("status IN ('published', 'draft')", name="ck_blog_posts_status"),
    )
    # slug 唯一索引（详情查询的自然键）
    op.create_index("ix_blog_posts_slug", "blog_posts", ["slug"], unique=True)
    # 分类筛选索引
    op.create_index("ix_blog_posts_category", "blog_posts", ["category"])
    # 作者外键索引（私密文章按作者过滤）
    op.create_index("ix_blog_posts_author_id", "blog_posts", ["author_id"])
    # 列表查询主路径：status 过滤 + published_at 倒序
    op.create_index("ix_blog_posts_status_published_at", "blog_posts", ["status", "published_at"])
    # 标签数组 GIN 索引（tags.any() 过滤）
    op.create_index("ix_blog_posts_tags_gin", "blog_posts", ["tags"], postgresql_using="gin")


def downgrade() -> None:
    op.drop_index("ix_blog_posts_tags_gin", table_name="blog_posts")
    op.drop_index("ix_blog_posts_status_published_at", table_name="blog_posts")
    op.drop_index("ix_blog_posts_author_id", table_name="blog_posts")
    op.drop_index("ix_blog_posts_category", table_name="blog_posts")
    op.drop_index("ix_blog_posts_slug", table_name="blog_posts")
    op.drop_table("blog_posts")
    op.drop_table("blog_tags")
    op.drop_table("blog_categories")
    op.drop_column("users", "role")
