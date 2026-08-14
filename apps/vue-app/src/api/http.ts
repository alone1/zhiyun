/**
 * axios 封装 + 401 单飞刷新重试
 *
 * 拦截器结构：
 * - 请求拦截：按 auth 模式注入 Authorization 头
 * - 响应拦截：成功信封解包 → 401 单飞刷新重试 → 错误信封解析
 *
 * 统一响应信封（backend/app/schemas/common.py ApiResponse 的 TS 镜像）：
 *   { code, message, data }，code=200 业务成功，错误时 code 镜像 HTTP 状态码
 *
 * 双 token 刷新机制（与 react-app http.ts 同一后端契约）：
 * - 仅 auth: true 的请求在 401 时触发刷新（login 的 401 是"密码错"，不能触发）
 * - 并发 401 共享同一个 refresh promise（单飞）——后端轮换下并发刷新
 *   会导致旧 token 复用检测撤销整个家族
 * - 刷新成功后用新 access token 重试原请求一次
 * - 刷新返回 401 → 清 token + 回调登出；网络错误 → 保留 token（服务器未拒绝）
 */
import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import { clearAuth, getAccessToken, getRefreshToken, setTokens } from './tokenStorage';
import type { ApiEnvelope, TokenPair } from '@/types/api';

// axios 配置扩展：authMode / _retried 挂到 AxiosRequestConfig 上，
// 避免与 axios 自带的 auth（HTTP Basic 凭据）字段冲突
declare module 'axios' {
  export interface AxiosRequestConfig {
    /**
     * 认证模式：
     * - true：必须携带 Authorization 头，401 时走单飞刷新重试（登录态接口）
     * - 'optional'：有 token 才携带；401 刷新失败则退化为匿名重试（公开接口）
     * - false（默认）：不携带、不刷新（login 本身）
     */
    authMode?: boolean | 'optional';
    /** 内部标记：刷新后的重试请求，防止无限循环 */
    _retried?: boolean;
  }
}

export class ApiError extends Error {
  /** HTTP 状态码（0 为网络失败/超时） */
  status: number;
  /** 信封业务码（镜像 HTTP 状态码） */
  code: number;

  constructor(status: number, detail: string, code?: number) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.code = code ?? status;
  }
}

export type ApiRequestConfig = AxiosRequestConfig;

const API_BASE = import.meta.env.DEV
  ? (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8800/api/v1')
  : '/api/v1';

export const http = axios.create({ baseURL: API_BASE, timeout: 15000 });

let refreshPromise: Promise<boolean> | null = null;
let onUnauthorized: (() => void) | null = null;

/** 注册 refresh 失败（401）时的登出回调，由 auth store 初始化时调用一次 */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

/** 用 refresh token 换新 token 对，成功返回 true（裸 axios，防拦截器递归） */
export async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  try {
    const res = await axios.post<ApiEnvelope<TokenPair>>(
      `${API_BASE}/auth/refresh`,
      { refresh_token: refreshToken },
      { timeout: 15000 },
    );
    const envelope = res.data;
    if (envelope.code !== 200 || !envelope.data) return false;
    // 轮换：旧 refresh token 已立即失效，必须整体替换
    setTokens(envelope.data.access_token, envelope.data.refresh_token);
    return true;
  } catch (e) {
    if (axios.isAxiosError(e) && e.response?.status === 401) {
      // 401：token 无效或已被撤销 → 登出
      clearAuth();
      onUnauthorized?.();
    }
    // 网络错误：服务器未拒绝，保留 token
    return false;
  }
}

// ── 请求拦截：注入 Authorization ──────────────────────

http.interceptors.request.use((config) => {
  const { authMode = false } = config;
  const token = getAccessToken();
  // 无 token 时不拼 Authorization（避免发出 `Bearer null`）
  if ((authMode === true || authMode === 'optional') && token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── 响应拦截：解包 → 401 单飞刷新重试 → 错误解析 ──────

http.interceptors.response.use(
  (response) => {
    const envelope = response.data as ApiEnvelope<unknown>;
    if (envelope && typeof envelope === 'object' && envelope.code === 200) {
      // 解包信封：拦截器语义上返回 data（axios 类型签名仍要求 AxiosResponse，
      // 调用方通过 apiGet<T> 泛型重新标注）
      return envelope.data as any;
    }
    // 2xx 但业务码非 200：契约异常，按错误抛出
    return Promise.reject(
      new ApiError(response.status, envelope?.message ?? '响应异常', envelope?.code),
    );
  },
  async (error: AxiosError) => {
    const config = error.config as ApiRequestConfig | undefined;

    // 401 单飞刷新重试
    if (error.response?.status === 401 && config && !config._retried) {
      if (config.authMode === true) {
        refreshPromise ??= refreshTokens().finally(() => {
          refreshPromise = null;
        });
        const ok = await refreshPromise;
        if (!ok) throw new ApiError(401, '登录已过期，请重新登录');
        config._retried = true;
        return http.request(config);
      }
      if (config.authMode === 'optional') {
        // 公开接口 + 过期 token：尝试刷新一次，失败则退化为匿名重试
        refreshPromise ??= refreshTokens().finally(() => {
          refreshPromise = null;
        });
        const ok = await refreshPromise;
        config._retried = true;
        config.authMode = ok ? true : false;
        return http.request(config);
      }
    }

    // 错误信封解析：优先 envelope.message
    const envelope = (error.response?.data ?? {}) as Partial<ApiEnvelope<unknown>>;
    if (typeof envelope.message === 'string' && envelope.message) {
      throw new ApiError(error.response?.status ?? 0, envelope.message);
    }
    if (error.code === 'ECONNABORTED') throw new ApiError(0, '请求超时，请稍后重试');
    if (!error.response) throw new ApiError(0, '网络连接失败，请稍后重试');
    throw new ApiError(error.response.status, '请求失败，请稍后重试');
  },
);

// ── 请求方法封装（响应拦截器已解包为 data） ────────────

export function apiGet<T>(path: string, config?: ApiRequestConfig): Promise<T> {
  return http.get(path, config) as Promise<T>;
}

export function apiPost<T>(
  path: string,
  data?: unknown,
  config?: ApiRequestConfig,
): Promise<T> {
  return http.post(path, data, config) as Promise<T>;
}

export function apiPut<T>(
  path: string,
  data?: unknown,
  config?: ApiRequestConfig,
): Promise<T> {
  return http.put(path, data, config) as Promise<T>;
}

export function apiPatch<T>(
  path: string,
  data?: unknown,
  config?: ApiRequestConfig,
): Promise<T> {
  return http.patch(path, data, config) as Promise<T>;
}

export function apiDelete<T>(path: string, config?: ApiRequestConfig): Promise<T> {
  return http.delete(path, config) as Promise<T>;
}

// DEV-only 调试钩子：console 里可调用 window.__api.refreshTokens 验证刷新链路
if (import.meta.env.DEV) {
  (window as unknown as { __api?: unknown }).__api = { apiGet, refreshTokens };
}
