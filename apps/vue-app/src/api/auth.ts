/**
 * 认证接口（backend/app/api/v1/auth.py）
 */
import { apiGet, apiPost } from './http';
import { getRefreshToken } from './tokenStorage';
import type { MeUser, TokenPair } from '@/types/api';

/** POST /auth/login（authMode: false——login 的 401 是"密码错"，不能触发刷新） */
export function loginApi(userName: string, password: string): Promise<TokenPair> {
  return apiPost<TokenPair>(
    '/auth/login',
    { user_name: userName, password },
    { authMode: false },
  );
}

/** GET /auth/me（登录态接口，401 走单飞刷新） */
export function fetchMe(): Promise<MeUser> {
  return apiGet<MeUser>('/auth/me', { authMode: true });
}

/** POST /auth/logout 撤销 refresh token，失败不阻塞登出（尽力而为） */
export async function logoutApi(): Promise<void> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return;
  try {
    await apiPost('/auth/logout', { refresh_token: refreshToken }, { authMode: false });
  } catch {
    // 网络错误时本地登出即可，服务端 token 到期自动失效
  }
}
