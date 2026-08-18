import { z } from 'zod';

/**
 * 后端契约的 zod 运行时镜像（backend/app/schemas/）
 * - 请求 schema：api 函数发送前校验（表单校验后的第二道防线）
 * - 响应 schema：http 层解包后校验 data，防止前后端契约漂移
 */

// ── 请求体（约束镜像 backend/app/schemas/auth.py）──

export const loginRequestSchema = z.object({
  user_name: z.string(),
  password: z.string(),
});

export const registerRequestSchema = z.object({
  user_name: z.string().min(3, { error: '用户名至少 3 个字符' }).max(50, { error: '用户名最长 50 个字符' }),
  password: z.string().min(6, { error: '密码至少 6 位' }).max(128, { error: '密码最长 128 位' }),
  phone: z.string().max(20, { error: '手机号最长 20 个字符' }).optional(),
  email: z.string().max(255, { error: '邮箱最长 255 个字符' }).optional(),
});

export const refreshRequestSchema = z.object({
  refresh_token: z.string().min(1, { error: 'refresh token 不能为空' }),
});

export const logoutRequestSchema = refreshRequestSchema;

// ── 响应 data（镜像后端响应 Schema）──

export const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  token_type: z.literal('bearer'),
  expires_in: z.number().int().positive(),
});

export const registerResponseSchema = z.object({
  id: z.string().uuid(), // 后端 User.id 为 String(36) UUID
  user_name: z.string(),
  phone: z.string().max(20).nullable(),
  email: z.string().max(255).nullable(),
  create_time: z.iso.datetime(), // Pydantic datetime → ISO 8601
});

export const messageResponseSchema = z.object({
  message: z.string(),
});

/**
 * GET /auth/me 响应（backend/app/schemas/auth.py MeResponse）
 * role_name 为角色中文名（roles 表，前端角色标签直接使用）。
 */
export const meResponseSchema = z.object({
  id: z.string(),
  user_name: z.string(),
  role: z.string(),
  role_name: z.string().optional().default(''),
  permissions: z.array(z.string()).optional().default([]),
});

// ── 博客响应 data（镜像 backend/app/schemas/blog.py）──

export const blogAuthorSchema = z.object({
  id: z.string(),
  user_name: z.string(),
});

export const blogListItemSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  excerpt: z.string(),
  cover_image: z.string().nullable(),
  category: z.string(),
  category_name: z.string().nullable(),
  tags: z.array(z.string()),
  visibility: z.enum(['public', 'private']),
  status: z.enum(['published', 'draft']),
  reading_time: z.number().int().nullable(),
  featured: z.boolean(),
  published_at: z.iso.datetime(),
  updated_at: z.iso.datetime().nullable(),
  author: blogAuthorSchema,
});

export const blogListDataSchema = z.object({
  items: z.array(blogListItemSchema),
  total: z.number().int(),
  page: z.number().int(),
  page_size: z.number().int(),
});

export const blogDetailSchema = blogListItemSchema.extend({
  content: z.string(),
  related_posts: z.array(blogListItemSchema),
});

export const blogCategoryInfoSchema = z.object({
  slug: z.string(),
  name: z.string(),
  color: z.string().nullable(),
  description: z.string().nullable(),
  count: z.number().int(),
});

export const blogTagInfoSchema = z.object({
  slug: z.string(),
  name: z.string(),
  color: z.string().nullable(),
  count: z.number().int(),
});

export const blogArchiveYearSchema = z.object({
  year: z.string(),
  posts: z.array(blogListItemSchema),
});

export const blogMetaSchema = z.object({
  total_posts: z.number().int(),
  featured_post: blogListItemSchema.nullable(),
  categories: z.array(blogCategoryInfoSchema),
  tags: z.array(blogTagInfoSchema),
  recent_posts: z.array(blogListItemSchema),
});

/** 归档接口 data：按年分组的文章列表（归档页按需调用，不随 meta 下发） */
export const blogArchiveSchema = z.array(blogArchiveYearSchema);

// ── 类型导出（替代手写 interface，保证与 schema 同步）──

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type TokenPair = z.infer<typeof tokenResponseSchema>;
export type RegisterResponse = z.infer<typeof registerResponseSchema>;
export type MeUser = z.infer<typeof meResponseSchema>;
export type BlogListItem = z.infer<typeof blogListItemSchema>;
export type BlogListData = z.infer<typeof blogListDataSchema>;
export type BlogDetail = z.infer<typeof blogDetailSchema>;
export type BlogMeta = z.infer<typeof blogMetaSchema>;
export type BlogArchiveYear = z.infer<typeof blogArchiveYearSchema>;

/** 取 zod 校验失败的第一条错误信息（中文，用于请求体校验失败提示） */
export function firstZodErrorMessage(err: z.ZodError): string {
  return err.issues[0]?.message ?? '请求参数不正确';
}
