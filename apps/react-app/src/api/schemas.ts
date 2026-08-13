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

// ── 类型导出（替代手写 interface，保证与 schema 同步）──

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type TokenPair = z.infer<typeof tokenResponseSchema>;
export type RegisterResponse = z.infer<typeof registerResponseSchema>;

/** 取 zod 校验失败的第一条错误信息（中文，用于请求体校验失败提示） */
export function firstZodErrorMessage(err: z.ZodError): string {
  return err.issues[0]?.message ?? '请求参数不正确';
}
