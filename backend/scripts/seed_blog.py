"""
博客种子脚本 — 幂等写入 admin 账号、分类/标签注册表与 10 篇存量文章

运行方式（在 backend 目录下）：
    python -m scripts.seed_blog

说明：
- 幂等：按 user_name / slug 重复执行安全，不会产生重复数据
- admin 账号：ZhiYun，密码取 ZHIYUN_ADMIN_PASSWORD（环境变量 > backend/.env > 默认值），
  已存在时只补 role="admin"，绝不重置密码
- 分类/标签注册表从 seed_data/blog_posts.json 同步（新增或刷新元数据），
  文章标签中未注册的孤儿 slug 会自动补进注册表（展示名取原串）
- 文章重跑时只刷新内容字段，保留 author_id / created_at / visibility / status（管理端可能已修改）
"""
import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from pydantic_settings import BaseSettings
from sqlalchemy import select

from app.core.database import async_session_factory
from app.core.security import hash_password
from app.models.blog import BlogCategory, BlogPost, BlogTag
from app.models.user import User

SEED_DATA_PATH = Path(__file__).resolve().parent.parent / "seed_data" / "blog_posts.json"
DEFAULT_ADMIN_PASSWORD = "zhiyun123456"


class SeedSettings(BaseSettings):
    """种子脚本配置（优先级与 app.core.config 一致：环境变量 > .env > 默认值）"""

    ZHIYUN_ADMIN_PASSWORD: str = DEFAULT_ADMIN_PASSWORD

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True


def _parse_date(value: str) -> datetime:
    """'YYYY-MM-DD' → tz-aware UTC datetime"""
    return datetime.strptime(value, "%Y-%m-%d").replace(tzinfo=timezone.utc)


async def _upsert_admin(db, password: str, using_default: bool) -> str:
    """确保 ZhiYun admin 账号存在，返回其 id。已存在时只补角色，绝不重置密码。"""
    user = (await db.execute(select(User).where(User.user_name == "ZhiYun"))).scalar_one_or_none()
    if user is None:
        user = User(user_name="ZhiYun", password_hash=hash_password(password), role="admin")
        db.add(user)
        action = "创建用户 ZhiYun (admin)"
        if using_default:
            action += f"，初始密码为默认值 {DEFAULT_ADMIN_PASSWORD}，请尽快通过环境变量 ZHIYUN_ADMIN_PASSWORD 修改"
    else:
        if user.role != "admin":
            user.role = "admin"
            action = f"更新用户 ZhiYun：role -> admin（密码未改动）"
        else:
            action = "用户 ZhiYun 已存在且为 admin（不变）"
    await db.flush()
    return user.id, action


async def _upsert_registry_rows(db, model, rows: list[dict], what: str) -> tuple[int, int]:
    """按主键 slug upsert 注册表行，返回 (新增数, 更新数)。"""
    created = updated = 0
    existing = {
        row.slug: row
        for row in (await db.execute(select(model))).scalars()
    }
    for data in rows:
        row = existing.get(data["slug"])
        if row is None:
            db.add(model(**data))
            created += 1
            continue
        # 注册表元数据以种子 JSON 为准（管理端落地前，种子即源）
        changed = False
        for key in ("name", "color", "description"):
            if hasattr(row, key) and getattr(row, key) != data.get(key):
                setattr(row, key, data.get(key))
                changed = True
        if changed:
            updated += 1
    return created, updated


async def _ensure_orphan_tags(db, tag_slugs: set[str]) -> int:
    """文章引用了但注册表不存在的标签，自动补注册（展示名取原串）。"""
    existing = {t.slug for t in (await db.execute(select(BlogTag))).scalars()}
    missing = tag_slugs - existing
    for slug in missing:
        db.add(BlogTag(slug=slug, name=slug))
    return len(missing)


async def _upsert_posts(db, admin_id: str, posts: list[dict]) -> tuple[int, int]:
    """按 slug upsert 文章，返回 (新增数, 更新数)。重跑不覆盖管理端字段。"""
    created = updated = 0
    existing = {
        p.slug: p
        for p in (await db.execute(select(BlogPost))).scalars()
    }
    for data in posts:
        post = existing.get(data["slug"])
        if post is None:
            db.add(
                BlogPost(
                    slug=data["slug"],
                    title=data["title"],
                    excerpt=data["excerpt"],
                    content=data["content"],
                    cover_image=data["cover_image"],
                    category=data["category"],
                    tags=data["tags"],
                    visibility="public",
                    status="published",
                    author_id=admin_id,
                    published_at=_parse_date(data["published_at"]),
                    created_at=_parse_date(data["published_at"]),
                    updated_at=_parse_date(data["updated_at"]) if data.get("updated_at") else None,
                    reading_time=data["reading_time"],
                    featured=data["featured"],
                )
            )
            created += 1
            continue
        # 只刷新内容字段，保留 author_id / created_at / visibility / status
        changed = False
        for key in ("title", "excerpt", "content", "cover_image", "category", "tags", "reading_time", "featured"):
            if getattr(post, key) != data[key]:
                setattr(post, key, data[key])
                changed = True
        new_published = _parse_date(data["published_at"])
        if post.published_at != new_published:
            post.published_at = new_published
            changed = True
        new_updated = _parse_date(data["updated_at"]) if data.get("updated_at") else None
        if post.updated_at != new_updated:
            post.updated_at = new_updated
            changed = True
        if changed:
            updated += 1
    return created, updated


async def main() -> None:
    # Windows GBK 控制台也能正常打印中文
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except AttributeError:
        pass

    settings = SeedSettings()
    using_default = settings.ZHIYUN_ADMIN_PASSWORD == DEFAULT_ADMIN_PASSWORD

    with open(SEED_DATA_PATH, encoding="utf-8") as f:
        data = json.load(f)
    posts = data["posts"]
    categories = data["categories"]
    tags = data["tags"]

    async with async_session_factory() as db:
        try:
            admin_id, user_msg = await _upsert_admin(db, settings.ZHIYUN_ADMIN_PASSWORD, using_default)

            cat_created, cat_updated = await _upsert_registry_rows(db, BlogCategory, categories, "分类")
            tag_created, tag_updated = await _upsert_registry_rows(db, BlogTag, tags, "标签")
            # 文章引用但注册表缺失的标签（如 qiankun / vscode）自动补注册
            used_tag_slugs = {t for p in posts for t in p["tags"]}
            orphan_created = await _ensure_orphan_tags(db, used_tag_slugs)

            post_created, post_updated = await _upsert_posts(db, admin_id, posts)

            await db.commit()
        except Exception:
            await db.rollback()
            raise

    total_tags = len(tags) + orphan_created
    print("== 博客种子执行完成 ==")
    print(f"  {user_msg}")
    print(f"  分类：{cat_created} 创建 / {cat_updated} 更新 / {len(categories) - cat_created - cat_updated} 不变")
    print(f"  标签：{tag_created} 创建 / {tag_updated} 更新 / {len(tags) - tag_created - tag_updated} 不变 / 孤儿补注册 {orphan_created}")
    print(f"  文章：{post_created} 创建 / {post_updated} 更新 / {len(posts) - post_created - post_updated} 不变")


def run() -> None:
    """poetry scripts 入口（同步包装）"""
    asyncio.run(main())


if __name__ == "__main__":
    run()
