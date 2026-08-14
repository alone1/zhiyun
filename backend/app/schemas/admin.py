"""
管理端 Pydantic Schema — /admin 前缀接口的请求体与响应体

- 文章写接口：POST 创建（默认草稿）、PUT 全量更新、PATCH 部分更新
- 分类/标签：slug 为不可变主键，PUT 只改展示字段
"""
from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

from app.schemas.blog import BlogListItem

# slug 规范：小写字母/数字，词间单连字符（中文标题无法生成时前端回退时间戳）
SLUG_PATTERN = r"^[a-z0-9]+(?:-[a-z0-9]+)*$"

# 公开读面的静态路由段，slug 撞上会导致文章详情不可达
RESERVED_SLUGS = {"meta", "archive"}


# ── 文章 ──────────────────────────────────────────────

class AdminPostCreate(BaseModel):
    """创建文章请求（管理端惯例：新建默认草稿）"""
    slug: str = Field(
        ...,
        min_length=1,
        max_length=100,
        pattern=SLUG_PATTERN,
        description="文章别名（URL slug，小写字母数字与连字符）",
    )
    title: str = Field(..., min_length=1, max_length=255)
    excerpt: Optional[str] = Field(None, description="摘要，缺省时从正文派生")
    content: str = Field(..., min_length=1, description="正文（Markdown）")
    category: str = Field(..., min_length=1, max_length=50, description="分类 slug（须已注册）")
    tags: list[str] = Field(default_factory=list, description="标签 slug 数组（须已注册）")
    cover_image: Optional[str] = Field(None, max_length=500, description="封面 URL")
    visibility: Literal["public", "private"] = "public"
    status: Literal["published", "draft"] = "draft"
    featured: bool = False
    reading_time: Optional[int] = Field(None, ge=1, le=600, description="缺省时按正文估算")

    @model_validator(mode="after")
    def check_reserved_slug(self):
        if self.slug in RESERVED_SLUGS:
            raise ValueError(f"slug 不能使用保留字：{self.slug}")
        return self


class AdminPostUpdate(BaseModel):
    """全量更新请求（编辑页提交完整表单）"""
    slug: str = Field(..., min_length=1, max_length=100, pattern=SLUG_PATTERN)
    title: str = Field(..., min_length=1, max_length=255)
    excerpt: Optional[str] = None
    content: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1, max_length=50)
    tags: list[str] = Field(default_factory=list)
    cover_image: Optional[str] = Field(None, max_length=500)
    visibility: Literal["public", "private"] = "public"
    status: Literal["published", "draft"] = "draft"
    featured: bool = False
    reading_time: Optional[int] = Field(None, ge=1, le=600)

    @model_validator(mode="after")
    def check_reserved_slug(self):
        if self.slug in RESERVED_SLUGS:
            raise ValueError(f"slug 不能使用保留字：{self.slug}")
        return self


class AdminPostPatch(BaseModel):
    """部分更新请求（列表页快速切换状态/精选/可见性等），至少提供一个字段"""
    slug: Optional[str] = Field(None, min_length=1, max_length=100, pattern=SLUG_PATTERN)
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    excerpt: Optional[str] = None
    content: Optional[str] = Field(None, min_length=1)
    category: Optional[str] = Field(None, min_length=1, max_length=50)
    tags: Optional[list[str]] = None
    cover_image: Optional[str] = Field(None, max_length=500)
    visibility: Optional[Literal["public", "private"]] = None
    status: Optional[Literal["published", "draft"]] = None
    featured: Optional[bool] = None
    reading_time: Optional[int] = Field(None, ge=1, le=600)

    @model_validator(mode="after")
    def check_not_empty(self):
        """PATCH 必须至少携带一个字段，否则 422"""
        if not self.model_fields_set:
            raise ValueError("至少提供一个要更新的字段")
        if self.slug in RESERVED_SLUGS:
            raise ValueError(f"slug 不能使用保留字：{self.slug}")
        return self


class AdminPostDetail(BlogListItem):
    """管理端文章详情：列表字段 + 正文（编辑页回填，不含 related_posts）"""
    content: str


# ── 分类 / 标签 ────────────────────────────────────────

class AdminCategoryCreate(BaseModel):
    """创建分类（slug 为不可变主键）"""
    slug: str = Field(..., min_length=1, max_length=50, pattern=SLUG_PATTERN)
    name: str = Field(..., min_length=1, max_length=50)
    color: Optional[str] = Field(None, max_length=20)
    description: Optional[str] = None


class AdminCategoryUpdate(BaseModel):
    """更新分类展示字段（slug 不可改——文章松散引用它）"""
    name: str = Field(..., min_length=1, max_length=50)
    color: Optional[str] = Field(None, max_length=20)
    description: Optional[str] = None


class AdminTagCreate(BaseModel):
    """创建标签"""
    slug: str = Field(..., min_length=1, max_length=50, pattern=SLUG_PATTERN)
    name: str = Field(..., min_length=1, max_length=50)
    color: Optional[str] = Field(None, max_length=20)


class AdminTagUpdate(BaseModel):
    """更新标签展示字段（slug 不可改——文章 tags 数组存 slug）"""
    name: str = Field(..., min_length=1, max_length=50)
    color: Optional[str] = Field(None, max_length=20)
