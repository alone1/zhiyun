/**
 * 后端契约的 TS 镜像（backend/app/schemas/*.py）
 *
 * 管理端表单字段与请求体一一对应，刻意保留 snake_case 不做 camelCase 适配：
 * 若做适配，每个 create/update payload 都要反向映射一遍，纯增代码量。
 * 接口由后端 Pydantic + 统一信封兜底校验，前端靠 vue-tsc 保证类型。
 */

/** 统一响应信封（backend/app/schemas/common.py ApiResponse） */
export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T | null;
}

// ── 认证 ──────────────────────────────────────────────

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

/** GET /auth/me */
export interface MeUser {
  id: string;
  user_name: string;
  role: string; // viewer | editor | admin
  role_name: string; // 角色中文名（roles 表）
  /** RBAC 权限码（权威来源） */
  permissions: string[];
}

// ── RBAC 字典（GET /rbac/meta，数据库驱动权威来源） ─────

export interface RBACPermissionItem {
  code: string;
  name: string;
  module: string;
}

export interface RBACRoleItem {
  code: string;
  name: string;
}

export interface RBACMetaData {
  permissions: RBACPermissionItem[];
  roles: RBACRoleItem[];
}

// ── 博客文章 ──────────────────────────────────────────

export interface BlogAuthor {
  id: string;
  user_name: string;
}

/** 列表条目（不含 content，BlogListItem） */
export interface PostListItem {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover_image: string | null;
  category: string;
  category_name: string | null;
  tags: string[];
  visibility: 'public' | 'private';
  status: 'published' | 'draft';
  reading_time: number | null;
  featured: boolean;
  published_at: string;
  updated_at: string | null;
  author: BlogAuthor;
}

/** 管理端详情：列表字段 + 正文（AdminPostDetail，不含 related_posts） */
export interface PostDetail extends PostListItem {
  content: string;
}

export interface PostListData {
  items: PostListItem[];
  total: number;
  page: number;
  page_size: number;
}

/** POST /admin/posts 请求体（AdminPostCreate） */
export interface PostCreatePayload {
  slug: string;
  title: string;
  excerpt?: string | null;
  content: string;
  category: string;
  tags: string[];
  cover_image?: string | null;
  visibility: 'public' | 'private';
  status: 'published' | 'draft';
  featured: boolean;
  reading_time?: number | null;
}

/** PATCH /admin/posts/{id} 请求体（AdminPostPatch，至少一个字段） */
export type PostPatchPayload = Partial<PostCreatePayload>;

// ── 分类 / 标签注册表 ─────────────────────────────────

export interface CategoryInfo {
  slug: string;
  name: string;
  color: string | null;
  description: string | null;
  count: number;
}

export interface TagInfo {
  slug: string;
  name: string;
  color: string | null;
  count: number;
}

export interface CategoryCreatePayload {
  slug: string;
  name: string;
  color?: string | null;
  description?: string | null;
}

/** 更新分类：slug 不可改 */
export interface CategoryUpdatePayload {
  name: string;
  color?: string | null;
  description?: string | null;
}

export interface TagCreatePayload {
  slug: string;
  name: string;
  color?: string | null;
}

/** 更新标签：slug 不可改 */
export interface TagUpdatePayload {
  name: string;
  color?: string | null;
}

// ── 用户管理（RBAC） ─────────────────────────────────

/** GET /admin/users 列表项（AdminUserItem） */
export interface AdminUserItem {
  id: string;
  user_name: string;
  email: string | null;
  phone: string | null;
  role: string;
  permissions: string[];
  create_time: string;
}

export interface AdminUserListData {
  items: AdminUserItem[];
  total: number;
  page: number;
  page_size: number;
}

/** PATCH /admin/users/{id} 请求体（AdminUserRoleUpdate） */
export interface AdminUserRoleUpdate {
  role: string;
}

// ── 上传 ──────────────────────────────────────────────

/** POST /upload/image 响应 data（backend/app/schemas/upload.py UploadImageData） */
export interface UploadImageData {
  url: string;
}

// ── 公开博客 meta（dashboard 统计用） ─────────────────

export interface BlogMetaData {
  total_posts: number;
  featured_post: PostListItem | null;
  categories: CategoryInfo[];
  tags: TagInfo[];
  recent_posts: PostListItem[];
}
