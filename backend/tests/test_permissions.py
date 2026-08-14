"""
博客权限判定纯函数测试（无 DB / Redis 依赖）

覆盖 is_admin / can_edit_post / can_view_post 的权限矩阵，
管理端 CRUD 落地后直接复用这些判定。
"""
from datetime import datetime, timezone

from app.models.blog import BlogPost
from app.models.user import User
from app.utils.permissions import is_admin, can_edit_post, can_view_post


def _make_user(user_id: str = "u1", role: str = "user") -> User:
    return User(id=user_id, user_name=f"user-{user_id}", password_hash="x", role=role)


def _make_post(
    author_id: str = "u1",
    visibility: str = "public",
    status: str = "published",
) -> BlogPost:
    now = datetime.now(timezone.utc)
    return BlogPost(
        id="p1",
        slug="test-post",
        title="测试文章",
        excerpt="摘要",
        content="正文",
        category="frontend",
        tags=["react"],
        visibility=visibility,
        status=status,
        author_id=author_id,
        published_at=now,
        created_at=now,
    )


# ── is_admin ──────────────────────────────────────────

def test_is_admin_none_is_false():
    assert is_admin(None) is False


def test_is_admin_regular_user_is_false():
    assert is_admin(_make_user(role="user")) is False


def test_is_admin_admin_is_true():
    assert is_admin(_make_user(role="admin")) is True


# ── can_edit_post ─────────────────────────────────────

def test_edit_anonymous_is_false():
    assert can_edit_post(_make_post(), None) is False


def test_edit_author_can_edit_own_post():
    assert can_edit_post(_make_post(author_id="u1"), _make_user(user_id="u1")) is True


def test_edit_other_user_cannot_edit():
    assert can_edit_post(_make_post(author_id="u1"), _make_user(user_id="u2")) is False


def test_edit_admin_can_edit_any_post():
    assert (
        can_edit_post(_make_post(author_id="u1"), _make_user(user_id="u2", role="admin"))
        is True
    )


# ── can_view_post ─────────────────────────────────────

def test_view_public_post_visible_to_anonymous():
    assert can_view_post(_make_post(visibility="public"), None) is True


def test_view_public_post_visible_to_any_user():
    assert (
        can_view_post(_make_post(visibility="public"), _make_user(user_id="u2")) is True
    )


def test_view_private_post_visible_to_author():
    assert (
        can_view_post(_make_post(visibility="private"), _make_user(user_id="u1")) is True
    )


def test_view_private_post_hidden_from_anonymous():
    assert can_view_post(_make_post(visibility="private"), None) is False


def test_view_private_post_hidden_from_other_user():
    assert (
        can_view_post(_make_post(visibility="private"), _make_user(user_id="u2")) is False
    )


def test_view_private_post_visible_to_admin():
    assert (
        can_view_post(
            _make_post(visibility="private"), _make_user(user_id="u2", role="admin")
        )
        is True
    )


def test_view_draft_hidden_from_everyone_in_list():
    # 列表可见性只看已发布文章；草稿由详情路由用 can_edit_post 单独处理
    assert can_view_post(_make_post(status="draft"), None) is False
    assert can_view_post(_make_post(status="draft"), _make_user(user_id="u1")) is False
    assert (
        can_view_post(_make_post(status="draft"), _make_user(role="admin")) is False
    )
