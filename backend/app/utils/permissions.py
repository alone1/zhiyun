"""
博客权限判定工具（纯函数，无 I/O）

管理端 CRUD 路由直接复用：
- 编辑/删除文章：can_edit_post
- 列表/详情可见性：can_view_post
- 草稿锁定策略：can_edit_content（RBAC 严格分级：editor 只能编辑自己的草稿）
"""
from typing import Optional

from app.models.blog import BlogPost
from app.models.user import User


def is_admin(user: Optional[User]) -> bool:
    """是否为管理员（管理员对所有文章拥有全部权限）"""
    return user is not None and user.role == "admin"


def can_edit_post(post: BlogPost, user: Optional[User]) -> bool:
    """编辑/删除权限：管理员或作者本人。私密文章的可见性同样复用此判定。"""
    return is_admin(user) or (user is not None and post.author_id == user.id)


def can_view_post(post: BlogPost, user: Optional[User]) -> bool:
    """列表可见性：仅已发布；public 所有人可见；private 仅作者/管理员。"""
    return post.status == "published" and (
        post.visibility == "public" or can_edit_post(post, user)
    )


def can_edit_content(
    post: BlogPost, user: Optional[User], fields: dict
) -> tuple[bool, Optional[str]]:
    """
    RBAC 草稿锁定策略（editor 严格分级，独立于 can_edit_post——后者语义冻结供可见性复用）：

    - 非 admin 编辑已发布文章（含转草稿）→ 拒绝
    - 字段含 status='published' → 拒绝（发布需 blog:publish）
    - 字段含 featured=true → 拒绝（精选属 publish 级策展）
    - 草稿内编辑放行

    Returns:
        (是否允许, 拒绝原因)；允许时原因为 None
    """
    if is_admin(user):
        return True, None
    if post.status == "published":
        return False, "已发布文章仅管理员可编辑"
    if fields.get("status") == "published":
        return False, "发布文章需要权限：blog:publish"
    if fields.get("featured") is True:
        return False, "设置精选需要权限：blog:publish"
    return True, None
