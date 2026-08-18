// ---- 认证相关 ----
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_in: number;
}

export interface TokenPayload {
  sub: string;       // user uuid
  username: string;
  email: string;
  role: string;
  // 注意：当前后端只在 JWT 中编码 role claim，permissions 不编码进 JWT
  //（动态分配需即时生效），此字段仅文档预留（见 backend/app/services/rbac_service.py）
  permissions: string[];
  iat: number;
  exp: number;
  jti: string;       // jwt unique id
  type: 'access';
}

// ---- 用户相关 ----
export interface UserResponse {
  id: string;
  username: string;
  email: string;
  role: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface UserProfile extends UserResponse {
  bio?: string;
  github?: string;
  twitter?: string;
  website?: string;
}

// ---- 博客相关 ----
export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  cover_image?: string;
  tags: string[];
  is_published: boolean;
  is_draft: boolean;
  author: UserResponse;
  published_at?: string;
  created_at: string;
  updated_at: string;
}

export interface BlogListResponse {
  items: BlogPost[];
  total: number;
  page: number;
  page_size: number;
}

// ---- 项目相关 ----
export interface Project {
  id: string;
  slug: string;
  title: string;
  description: string;
  content: string;
  cover_image?: string;
  tech_stack: string[];
  live_url?: string;
  github_url?: string;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectListResponse {
  items: Project[];
  total: number;
  page: number;
  page_size: number;
}

// ---- 权限相关 ----
export type Role = 'admin' | 'editor' | 'viewer';

export const ROLES: Record<Role, string> = {
  admin: '管理员',
  editor: '编辑者',
  viewer: '访客',
} as const;

export const PERMISSIONS = {
  // 博客（已落地：backend/app/core/rbac.py）
  'blog:read': '查看已发布博客',
  'blog:read:draft': '查看草稿博客',
  'blog:create': '创建博客',
  'blog:update:own': '编辑自己的博客',
  'blog:update:any': '编辑所有博客',
  'blog:delete': '删除博客',
  'blog:publish': '发布/取消发布/精选',
  'blog:category:manage': '分类管理',
  'blog:tag:manage': '标签管理',
  // 用户管理（已落地：user:read / user:update:role）
  'user:read': '查看用户列表',
  'user:update:role': '修改用户角色',
  // 以下权限码尚未在数据库种子中启用（项目/系统/AI 模块未实现）
  'user:create': '创建用户',
  'user:delete': '删除用户',
  'project:read': '查看项目',
  'project:create': '创建项目',
  'project:update': '编辑项目',
  'project:delete': '删除项目',
  'system:config': '修改系统配置',
  'system:log': '查看系统日志',
  'ai:chat': '使用AI聊天',
  'ai:agent:manage': '管理AI Agent',
} as const;

export type Permission = keyof typeof PERMISSIONS;

/** 角色 → 权限矩阵（严格分级；镜像 backend/app/core/rbac.py ROLE_PERMISSIONS） */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  viewer: ['blog:read'],
  editor: ['blog:read', 'blog:create', 'blog:update:own'],
  admin: [
    'blog:read',
    'blog:read:draft',
    'blog:create',
    'blog:update:own',
    'blog:update:any',
    'blog:delete',
    'blog:publish',
    'blog:category:manage',
    'blog:tag:manage',
    'user:read',
    'user:update:role',
  ],
};

/** GET /auth/me 响应（snake_case 镜像 backend/app/schemas/auth.py MeResponse） */
export interface MeUser {
  id: string;
  user_name: string;
  role: Role;
  role_name: string; // 角色中文名（roles 表）
  permissions: Permission[];
}

// ---- API 通用类型 ----
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  detail?: string;
  status_code: number;
}

export interface PaginatedRequest {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}
