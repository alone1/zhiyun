"""创建 RBAC 三表（roles/permissions/role_permissions）并为存量 user 角色迁移为 viewer

Revision ID: 003
Revises: 002
Create Date: 2026-08-18
"""
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "003"
down_revision: Union[str, None] = "002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# ── RBAC 种子（与 backend/app/core/rbac.py 保持一致，修改需同步两处）──

ROLES = [
    {"code": "viewer", "name": "浏览者", "description": "只读用户，可浏览已发布博客"},
    {"code": "editor", "name": "编辑", "description": "内容作者，可创建/编辑自己的草稿"},
    {"code": "admin", "name": "管理员", "description": "全部权限，含发布/删除/分类标签管理/用户角色分配"},
]

PERMISSIONS = [
    ("blog:read", "查看已发布博客", "blog"),
    ("blog:read:draft", "查看草稿", "blog"),
    ("blog:create", "创建博客", "blog"),
    ("blog:update:own", "编辑自己的博客", "blog"),
    ("blog:update:any", "编辑所有博客", "blog"),
    ("blog:delete", "删除博客", "blog"),
    ("blog:publish", "发布/取消发布/精选", "blog"),
    ("blog:category:manage", "分类管理", "blog"),
    ("blog:tag:manage", "标签管理", "blog"),
    ("user:read", "查看用户列表", "user"),
    ("user:update:role", "分配用户角色", "user"),
]

ROLE_PERMISSIONS = {
    "viewer": ["blog:read"],
    "editor": ["blog:read", "blog:create", "blog:update:own"],
    "admin": [p[0] for p in PERMISSIONS],
}


def upgrade() -> None:
    # ── 建表 ──
    op.create_table(
        "roles",
        sa.Column("code", sa.String(20), primary_key=True),
        sa.Column("name", sa.String(50), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_table(
        "permissions",
        sa.Column("code", sa.String(50), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("module", sa.String(20), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
    )
    op.create_table(
        "role_permissions",
        sa.Column(
            "role_code",
            sa.String(20),
            sa.ForeignKey("roles.code", ondelete="CASCADE"),
            primary_key=True,
        ),
        sa.Column(
            "permission_code",
            sa.String(50),
            sa.ForeignKey("permissions.code", ondelete="CASCADE"),
            primary_key=True,
        ),
    )

    # ── 种子数据 ──
    now = datetime.now(timezone.utc)
    roles_tbl = sa.table(
        "roles",
        sa.column("code", sa.String),
        sa.column("name", sa.String),
        sa.column("description", sa.Text),
        sa.column("created_at", sa.DateTime(timezone=True)),
    )
    op.bulk_insert(
        roles_tbl,
        [
            {
                "code": r["code"],
                "name": r["name"],
                "description": r["description"],
                "created_at": now,
            }
            for r in ROLES
        ],
    )

    perms_tbl = sa.table(
        "permissions",
        sa.column("code", sa.String),
        sa.column("name", sa.String),
        sa.column("module", sa.String),
        sa.column("description", sa.Text),
    )
    op.bulk_insert(perms_tbl, [dict(zip(("code", "name", "module", "description"), p)) for p in PERMISSIONS])

    rp_tbl = sa.table(
        "role_permissions",
        sa.column("role_code", sa.String),
        sa.column("permission_code", sa.String),
    )
    op.bulk_insert(
        rp_tbl,
        [
            {"role_code": rc, "permission_code": pc}
            for rc, pcs in ROLE_PERMISSIONS.items()
            for pc in pcs
        ],
    )

    # ── 存量数据迁移：非三角色值（如 'user'）统一为 viewer ──
    op.execute("UPDATE users SET role = 'viewer' WHERE role NOT IN ('admin', 'editor', 'viewer')")


def downgrade() -> None:
    op.drop_table("role_permissions")
    op.drop_table("permissions")
    op.drop_table("roles")
