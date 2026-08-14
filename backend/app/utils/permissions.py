"""
博客权限判定工具（纯函数，无 I/O）

管理端 CRUD 路由直接复用：
- 编辑/删除文章：can_edit_post
- 列表/详情可见性：can_view_post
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
