"""
博客种子导出脚本 — 将数据库中的文章列表导出为种子 JSON

运行方式（在 backend 目录下）：
    python -m scripts.export_blog

说明：
- 只更新 seed_data/blog_posts.json 的 posts 段（categories/tags 段保持不变）
- 与 seed_blog 对称：导出后的 JSON 可直接被 seed 消费（日期格式 YYYY-MM-DD 兼容 _parse_date）
- 用途：文章以数据库为真实状态时，把当前文章固化为新库初始化数据
"""
import asyncio
import json
import sys
from datetime import datetime
from pathlib import Path

from sqlalchemy import select

from app.core.database import async_session_factory
from app.models.blog import BlogPost

SEED_DATA_PATH = Path(__file__).resolve().parent.parent / "seed_data" / "blog_posts.json"


def _fmt_date(value: datetime | None) -> str | None:
    """datetime → 'YYYY-MM-DD'（seed _parse_date 兼容）；None 原样"""
    return value.date().isoformat() if value is not None else None


async def main() -> None:
    # Windows GBK 控制台也能正常打印中文
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except AttributeError:
        pass

    with open(SEED_DATA_PATH, encoding="utf-8") as f:
        data = json.load(f)

    async with async_session_factory() as db:
        posts = (
            (await db.execute(select(BlogPost).order_by(BlogPost.published_at.desc())))
            .scalars()
            .all()
        )

    data["posts"] = [
        {
            "slug": p.slug,
            "title": p.title,
            "excerpt": p.excerpt,
            "content": p.content,
            "cover_image": p.cover_image,
            "category": p.category,
            "tags": list(p.tags),
            "published_at": _fmt_date(p.published_at),
            "updated_at": _fmt_date(p.updated_at),
            "reading_time": p.reading_time,
            "featured": p.featured,
        }
        for p in posts
    ]

    with open(SEED_DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print("== 博客种子导出完成 ==")
    print(f"  已导出 {len(posts)} 篇文章到 {SEED_DATA_PATH.name}（仅更新 posts 段）")


def run() -> None:
    """poetry scripts 入口（同步包装）"""
    asyncio.run(main())


if __name__ == "__main__":
    run()
