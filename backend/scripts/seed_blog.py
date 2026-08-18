"""
博客种子脚本 — 幂等写入 admin 账号、RBAC 角色/权限、分类/标签注册表与 10 篇存量文章

运行方式（在 backend 目录下）：
    python -m scripts.seed_blog

说明：
- 幂等：按 user_name / slug 重复执行安全，不会产生重复数据
- admin 账号：ZhiYun，密码取 ZHIYUN_ADMIN_PASSWORD（环境变量 > backend/.env > 默认值），
  已存在时只补 role="admin"，绝不重置密码
- RBAC 种子：roles/permissions 按 PK upsert，role_permissions 全删重建（幂等自愈），
  存量 'user' 角色防御性迁移为 'viewer'（与迁移 003 收敛，覆盖新库直接跑种子的路径）
- 分类/标签注册表从 seed_data/blog_posts.json 同步（新增或刷新元数据），
  文章标签中未注册的孤儿 slug 会自动补进注册表（展示名取原串）
- 文章**只创建缺失、已存在一律不动**（管理端数据永不被种子覆盖）；
  种子文章数据代表"新库初始化快照"，由 scripts.export_blog 从数据库导出
"""
import asyncio
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import delete, select, update

from app.core.database import async_session_factory
from app.core.rbac import PERMISSIONS, ROLE_PERMISSIONS, VALID_ROLES
from app.core.security import hash_password
from app.models.blog import BlogCategory, BlogPost, BlogTag
from app.models.rbac import Permission, Role, RolePermission
from app.models.user import User
from app.services import rbac_service

SEED_DATA_PATH = Path(__file__).resolve().parent.parent / "seed_data" / "blog_posts.json"
DEFAULT_ADMIN_PASSWORD = "zhiyun123456"

# RBAC 角色元数据（与 migrations/versions/003_create_rbac_tables.py 保持一致）
ROLE_NAMES = {"viewer": "浏览者", "editor": "编辑", "admin": "管理员"}
ROLE_DESCRIPTIONS = {
    "viewer": "只读用户，可浏览已发布博客",
    "editor": "内容作者，可创建/编辑自己的草稿",
    "admin": "全部权限，含发布/删除/分类标签管理/用户角色分配",
}


class SeedSettings(BaseSettings):
    """种子脚本配置（优先级与 app.core.config 一致：环境变量 > .env > 默认值）"""

    model_config = SettingsConfigDict(
        extra="ignore",  # .env 含 QINIU_* 等上传配置，种子脚本只关心自身字段
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
    )

    ZHIYUN_ADMIN_PASSWORD: str = DEFAULT_ADMIN_PASSWORD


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


async def _upsert_rbac(db) -> tuple[int, int, int, int]:
    """RBAC 幂等种子，返回 (角色新增, 角色更新, 权限新增/更新, user→viewer 迁移数)。

    - roles/permissions 按 PK upsert；role_permissions 全删重建（幂等且自愈）
    - 防御性迁移：存量 'user' 角色 → 'viewer'（迁移 003 已做，此处覆盖新库路径）
    """
    now = datetime.now(timezone.utc)
    created_roles = updated_roles = 0
    for code in VALID_ROLES:
        row = await db.get(Role, code)
        if row is None:
            db.add(
                Role(
                    code=code,
                    name=ROLE_NAMES[code],
                    description=ROLE_DESCRIPTIONS[code],
                    created_at=now,
                )
            )
            created_roles += 1
        elif row.name != ROLE_NAMES[code] or row.description != ROLE_DESCRIPTIONS[code]:
            row.name = ROLE_NAMES[code]
            row.description = ROLE_DESCRIPTIONS[code]
            updated_roles += 1

    created_perms = 0
    for code, meta in PERMISSIONS.items():
        row = await db.get(Permission, code)
        if row is None:
            db.add(Permission(code=code, name=meta["name"], module=meta["module"]))
            created_perms += 1
        elif row.name != meta["name"] or row.module != meta["module"]:
            row.name = meta["name"]
            row.module = meta["module"]
            created_perms += 1

    # 全删重建（幂等且自愈；本轮角色映射仅由种子维护）
    await db.execute(delete(RolePermission))
    for role_code, perms in ROLE_PERMISSIONS.items():
        for pc in perms:
            db.add(RolePermission(role_code=role_code, permission_code=pc))

    migrated = (
        await db.execute(update(User).where(User.role == "user").values(role="viewer"))
    ).rowcount
    # 字典变更后失效 /rbac/meta 缓存（前端字典权威来源为 DB）
    await rbac_service.invalidate_meta_cache()
    return created_roles, updated_roles, created_perms, migrated


async def _ensure_orphan_tags(db, tag_slugs: set[str]) -> int:
    """文章引用了但注册表不存在的标签，自动补注册（展示名取原串）。"""
    existing = {t.slug for t in (await db.execute(select(BlogTag))).scalars()}
    missing = tag_slugs - existing
    for slug in missing:
        db.add(BlogTag(slug=slug, name=slug))
    return len(missing)


async def _upsert_posts(db, admin_id: str, posts: list[dict]) -> tuple[int, int]:
    """按 slug 创建缺失文章，返回 (新增数, 不变数)。

    已存在的文章一律不动（管理端数据永不被种子覆盖）——
    种子文章数据代表"新库初始化快照"，由 scripts.export_blog 从数据库导出。
    """
    created = 0
    existing = {
        p.slug: p
        for p in (await db.execute(select(BlogPost))).scalars()
    }
    for data in posts:
        if data["slug"] in existing:
            continue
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
    return created, len(posts) - created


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
            r_created, r_updated, p_created, migrated = await _upsert_rbac(db)

            cat_created, cat_updated = await _upsert_registry_rows(db, BlogCategory, categories, "分类")
            tag_created, tag_updated = await _upsert_registry_rows(db, BlogTag, tags, "标签")
            # 文章引用但注册表缺失的标签（如 qiankun / vscode）自动补注册
            used_tag_slugs = {t for p in posts for t in p["tags"]}
            orphan_created = await _ensure_orphan_tags(db, used_tag_slugs)

            post_created, post_unchanged = await _upsert_posts(db, admin_id, posts)

            await db.commit()
        except Exception:
            await db.rollback()
            raise

    total_tags = len(tags) + orphan_created
    print("== 博客种子执行完成 ==")
    print(f"  {user_msg}")
    print(f"  RBAC：角色 {r_created} 创建 / {r_updated} 更新；权限 {p_created} 新增/更新；user→viewer 迁移 {migrated} 人")
    print(f"  分类：{cat_created} 创建 / {cat_updated} 更新 / {len(categories) - cat_created - cat_updated} 不变")
    print(f"  标签：{tag_created} 创建 / {tag_updated} 更新 / {len(tags) - tag_created - tag_updated} 不变 / 孤儿补注册 {orphan_created}")
    print(f"  文章：{post_created} 创建 / {post_unchanged} 不变（已存在不被覆盖）")


def run() -> None:
    """poetry scripts 入口（同步包装）"""
    asyncio.run(main())


if __name__ == "__main__":
    run()
