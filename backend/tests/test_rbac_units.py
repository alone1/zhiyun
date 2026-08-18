"""
RBAC 单测：矩阵常量完整性 / 缓存 key / require_permission / admin 兜底

全部为纯函数级测试（无真实 DB/Redis 连接）。
"""
import pytest
from fastapi import HTTPException

from app.core import rbac as rbac_core
from app.models.user import User
from app.services import rbac_service
from app.utils.deps import require_permission


def _make_user(user_id: str = "u1", role: str = "user") -> User:
    return User(id=user_id, user_name=f"user-{user_id}", password_hash="x", role=role)


# ── 矩阵常量完整性 ────────────────────────────────────

def test_all_permissions_matches_permissions_keys():
    assert set(rbac_core.ALL_PERMISSIONS) == set(rbac_core.PERMISSIONS.keys())


def test_valid_roles_covers_matrix():
    assert set(rbac_core.VALID_ROLES) == set(rbac_core.ROLE_PERMISSIONS.keys())


def test_role_permissions_strictly_nested():
    viewer = set(rbac_core.ROLE_PERMISSIONS["viewer"])
    editor = set(rbac_core.ROLE_PERMISSIONS["editor"])
    admin = set(rbac_core.ROLE_PERMISSIONS["admin"])
    assert viewer < editor
    assert editor < admin


def test_admin_has_all_permissions():
    assert set(rbac_core.ROLE_PERMISSIONS["admin"]) == set(rbac_core.ALL_PERMISSIONS)


def test_editor_lacks_publish_delete_and_manage():
    editor = set(rbac_core.ROLE_PERMISSIONS["editor"])
    assert "blog:publish" not in editor
    assert "blog:delete" not in editor
    assert "blog:category:manage" not in editor
    assert "user:read" not in editor


def test_viewer_is_read_only():
    viewer = set(rbac_core.ROLE_PERMISSIONS["viewer"])
    assert viewer == {"blog:read"}


# ── 缓存 key ──────────────────────────────────────────

def test_cache_key_format():
    assert rbac_service._user_key("u1") == "rbac:user:u1"
    assert rbac_service._role_key("editor") == "rbac:role:editor"
    assert rbac_service._meta_key() == "rbac:meta"


# ── require_permission ────────────────────────────────

async def test_require_permission_granted(monkeypatch):
    checker = require_permission("blog:create")
    user = _make_user(role="editor")

    async def fake_get_user_permissions(db, u):
        return {"blog:read", "blog:create"}

    monkeypatch.setattr(rbac_service, "get_user_permissions", fake_get_user_permissions)
    assert await checker(current_user=user, db=None) is user


async def test_require_permission_denied(monkeypatch):
    checker = require_permission("blog:publish")
    user = _make_user(role="editor")

    async def fake_get_user_permissions(db, u):
        return {"blog:read", "blog:create"}

    monkeypatch.setattr(rbac_service, "get_user_permissions", fake_get_user_permissions)
    with pytest.raises(HTTPException) as exc_info:
        await checker(current_user=user, db=None)
    assert exc_info.value.status_code == 403
    assert "blog:publish" in exc_info.value.detail


# ── get_user_permissions admin 兜底 ───────────────────

async def test_get_user_permissions_admin_returns_all_without_db():
    # admin 短路在 redis/DB 之前，传 None 也不会报错
    perms = await rbac_service.get_user_permissions(None, _make_user(role="admin"))
    assert perms == set(rbac_core.ALL_PERMISSIONS)


async def test_get_user_permissions_none_user():
    assert await rbac_service.get_user_permissions(None, None) == set()
