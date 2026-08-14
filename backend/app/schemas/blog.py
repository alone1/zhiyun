"""
博客相关 Pydantic Schema — 请求体与响应体
"""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class BlogAuthor(BaseModel):
    """作者信息（对象形式：管理端未来需要 author id 做权限判定）"""
    id: str
    user_name: str

    class Config:
        from_attributes = True


class BlogListItem(BaseModel):
    """列表条目（不含 content）"""
    id: str
    slug: str
    title: str
    excerpt: str
    cover_image: Optional[str] = None
    category: str
    category_name: Optional[str] = None  # 服务层由分类注册表填充
    tags: list[str]
    visibility: str  # public | private
    status: str  # published | draft（管理端预留）
    reading_time: Optional[int] = None
    featured: bool = False
    published_at: datetime
    updated_at: Optional[datetime] = None
    author: BlogAuthor


class BlogListData(BaseModel):
    """分页列表 data"""
    items: list[BlogListItem]
    total: int
    page: int
    page_size: int


class BlogDetail(BlogListItem):
    """文章详情：列表字段 + 正文 + 相关推荐"""
    content: str
    related_posts: list[BlogListItem]


class BlogCategoryInfo(BaseModel):
    """分类元信息（含实时文章计数）"""
    slug: str
    name: str
    color: Optional[str] = None
    description: Optional[str] = None
    count: int


class BlogTagInfo(BaseModel):
    """标签元信息（含实时文章计数，名称/颜色来自注册表）"""
    slug: str
    name: str
    color: Optional[str] = None
    count: int


class BlogArchiveYear(BaseModel):
    """归档：按年分组"""
    year: str
    posts: list[BlogListItem]


class BlogMeta(BaseModel):
    """侧边栏 / 首页统计 聚合 data（不含列表内容，归档见 GET /blog/archive）"""
    total_posts: int
    featured_post: Optional[BlogListItem] = None
    categories: list[BlogCategoryInfo]
    tags: list[BlogTagInfo]
    recent_posts: list[BlogListItem]
