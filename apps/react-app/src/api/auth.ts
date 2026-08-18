import { z } from 'zod';
import { ApiError, apiFetch } from './http';
import {
  firstZodErrorMessage,
  loginRequestSchema,
  logoutRequestSchema,
  meResponseSchema,
  messageResponseSchema,
  refreshRequestSchema,
  registerRequestSchema,
  registerResponseSchema,
  tokenResponseSchema,
  type LoginRequest,
  type MeUser,
  type RegisterRequest,
  type RegisterResponse,
  type TokenPair,
} from './schemas';

/**
 * 认证接口封装，类型与后端 FastAPI 契约一致（backend/app/schemas/auth.py）
 * 请求/响应均经 zod 运行时校验（镜像后端 Pydantic 约束）
 * 注意：packages/shared-types 里的认证类型是旧 BFF 形状（email 登录），勿复用
 */

// 类型再导出（authStore 等从本文件导入）
export type { LoginRequest, MeUser, RegisterRequest, RegisterResponse, TokenPair };

/** 请求体发送前校验（第二道防线）：失败抛 ApiError(422)，复用现有 toast 链路 */
function parseRequestBody<T>(schema: z.ZodType<T>, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new ApiError(422, firstZodErrorMessage(parsed.error));
  return parsed.data;
}

export function loginApi(user_name: string, password: string): Promise<TokenPair> {
  const body = parseRequestBody(loginRequestSchema, { user_name, password });
  return apiFetch<TokenPair>(
    '/auth/login',
    { method: 'POST', body: JSON.stringify(body) },
    tokenResponseSchema,
  );
}

export function registerApi(payload: RegisterRequest): Promise<RegisterResponse> {
  const body = parseRequestBody(registerRequestSchema, payload);
  return apiFetch<RegisterResponse>(
    '/auth/register',
    { method: 'POST', body: JSON.stringify(body) },
    registerResponseSchema,
  );
}

/** refresh token 走 body 传参（后端契约），不走 header */
export function refreshApi(refresh_token: string): Promise<TokenPair> {
  const body = parseRequestBody(refreshRequestSchema, { refresh_token });
  return apiFetch<TokenPair>(
    '/auth/refresh',
    { method: 'POST', body: JSON.stringify(body) },
    tokenResponseSchema,
  );
}

export function logoutApi(refresh_token: string): Promise<{ message: string }> {
  const body = parseRequestBody(logoutRequestSchema, { refresh_token });
  return apiFetch<{ message: string }>(
    '/auth/logout',
    { method: 'POST', body: JSON.stringify(body) },
    messageResponseSchema,
  );
}

/**
 * GET /auth/me：当前用户信息（含 RBAC role/permissions）。
 * auth 模式走 401 单飞刷新；失败返回 null 不抛错——
 * 启动恢复场景不能因 me 失败强制登出（refresh 已成功，token 有效）。
 */
export async function meApi(): Promise<MeUser | null> {
  try {
    return await apiFetch<MeUser>('/auth/me', { method: 'GET', auth: true }, meResponseSchema);
  } catch {
    return null;
  }
}
