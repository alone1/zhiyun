"""
RBAC 权限常量 — 唯一事实源

角色与权限矩阵（严格分级）：
- viewer：仅 blog:read（存量 user 已迁移为 viewer）
- editor：blog:read + blog:create + blog:update:own（只能创建/编辑草稿）
- admin：全部权限（含发布/删除/分类标签管理/用户角色分配）

注意：migrations/versions/003_create_rbac_tables.py 内联复制了本文件的字面量
（迁移自包含，不 import app 代码），修改本文件时必须同步迁移内的种子数据。
"""
from typing import Final

# 权限码表：code -> {name 中文名, module 模块}
PERMISSIONS: Final[dict[str, dict[str, str]]] = {
    "blog:read": {"name": "查看已发布博客", "module": "blog"},
    "blog:read:draft": {"name": "查看草稿", "module": "blog"},
    "blog:create": {"name": "创建博客", "module": "blog"},
    "blog:update:own": {"name": "编辑自己的博客", "module": "blog"},
    "blog:update:any": {"name": "编辑所有博客", "module": "blog"},
    "blog:delete": {"name": "删除博客", "module": "blog"},
    "blog:publish": {"name": "发布/取消发布/精选", "module": "blog"},
    "blog:category:manage": {"name": "分类管理", "module": "blog"},
    "blog:tag:manage": {"name": "标签管理", "module": "blog"},
    "user:read": {"name": "查看用户列表", "module": "user"},
    "user:update:role": {"name": "分配用户角色", "module": "user"},
}

# 全部权限码（admin 兜底全集）
ALL_PERMISSIONS: Final[list[str]] = list(PERMISSIONS.keys())

# 有效角色（users.role 的合法值）
VALID_ROLES: Final[tuple[str, ...]] = ("viewer", "editor", "admin")

# 角色 -> 权限码列表（admin 为全集；get_user_permissions 对 admin 兜底返回全集）
ROLE_PERMISSIONS: Final[dict[str, list[str]]] = {
    "viewer": ["blog:read"],
    "editor": ["blog:read", "blog:create", "blog:update:own"],
    "admin": ALL_PERMISSIONS,
}

# 角色中文名（管理端展示）
ROLE_NAMES: Final[dict[str, str]] = {
    "viewer": "浏览者",
    "editor": "编辑",
    "admin": "管理员",
}
