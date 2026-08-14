import { z } from 'zod';
import { clearAuth, getAccessToken, getRefreshToken, setTokens } from './tokenStorage';

/**
 * 请求封装 + 401 单飞刷新重试
 *
 * 拦截器结构：
 * - requestInterceptor：拼接 URL、注入 Content-Type 与 Authorization 头
 * - responseInterceptor：401 单飞刷新重试 → 错误信封解析 → 成功信封解包 + zod 校验
 *
 * 统一响应信封（backend/app/schemas/common.py ApiResponse 的 TS 镜像）：
 *   { code, message, data }，code=200 业务成功，错误时 code 镜像 HTTP 状态码
 *
 * 双 token 刷新机制：
 * - 仅 auth: true 的请求在 401 时触发刷新（login 的 401 是"密码错"，不能触发）
 * - 并发 401 共享同一个 refresh promise（单飞）——后端轮换下并发刷新
 *   会导致旧 token 复用检测撤销整个家族
 * - 刷新成功后用新 access token 重试原请求一次
 * - 刷新返回 401 → 清 token + 回调登出；网络错误 → 保留 token（服务器未拒绝）
 */

/** 统一响应信封 */
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T | null;
}

/** 信封 + data 的 zod 校验器工厂：成功响应数据由调用方 schema 校验 */
export function apiResponseSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    code: z.number().int(),
    message: z.string(),
    data: dataSchema.nullable(),
  });
}

export class ApiError extends Error {
  /** HTTP 状态码（保留：authStore 依赖 err.status === 401；0 为网络失败） */
  status: number;
  /** 信封业务码（镜像 HTTP 状态码） */
  code: number;
  /** 人可读消息（保留：AuthModal 依赖 err.detail） */
  detail: string;

  constructor(status: number, detail: string, code?: number) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.code = code ?? status;
    this.detail = detail;
  }
}

export interface ApiRequestInit extends Omit<RequestInit, 'headers'> {
  /**
   * 认证模式：
   * - true：必须携带 Authorization 头，401 时走单飞刷新重试（登录态接口）
   * - 'optional'：有 token 才携带；401 时刷新失败则退化为匿名重试（公开接口，
   *   登录态用于私密内容可见性，过期 token 不影响公开内容展示）
   * - false（默认）：不携带
   */
  auth?: boolean | 'optional';
  headers?: Record<string, string>;
  /** 内部标记：刷新后的重试请求，防止无限循环 */
  _retried?: boolean;
}

const API_BASE = import.meta.env.DEV
  ? (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8800/api/v1')
  : '/api/v1';

let refreshPromise: Promise<boolean> | null = null;
let onUnauthorized: (() => void) | null = null;

/** 注册 refresh 失败（401）时的登出回调，由 authStore 在模块顶层调用一次 */
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

/** refresh 响应信封解包用（http 层自持，避免依赖领域 schema 造成循环引用） */
const refreshTokenPairSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
});

/** 用 refresh token 换新 token 对，成功返回 true */
export async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      // 401：token 无效或已被撤销 → 登出
      clearAuth();
      onUnauthorized?.();
      return false;
    }
    const parsed = apiResponseSchema(refreshTokenPairSchema).safeParse(await res.json());
    if (!parsed.success || parsed.data.code !== 200 || parsed.data.data === null) {
      // 信封异常：视为刷新失败（保守，不清 token）
      return false;
    }
    // 轮换：旧 refresh token 已立即失效，必须整体替换
    setTokens(parsed.data.data.access_token, parsed.data.data.refresh_token);
    return true;
  } catch {
    // 网络错误：服务器未拒绝，保留 token
    return false;
  }
}

/** 请求拦截：拼接 URL、注入 Content-Type 与 Authorization 头 */
function requestInterceptor(
  path: string,
  init: ApiRequestInit,
): { url: string; init: RequestInit } {
  const { auth = false, headers, _retried, ...rest } = init;
  // 无 token 时不拼 Authorization（避免发出 `Bearer null`）
  const token = getAccessToken();
  const authHeader: Record<string, string> =
    auth === true || (auth === 'optional' && token)
      ? { Authorization: `Bearer ${token}` }
      : {};
  return {
    url: `${API_BASE}${path}`,
    init: {
      ...rest,
      headers: {
        // 仅带 body 的请求设置 Content-Type：application/json 不属于 CORS 安全头，
        // 无 body 的 GET 也设置会触发跨域 OPTIONS 预检，造成多余请求
        ...(rest.body != null ? { 'Content-Type': 'application/json' } : {}),
        ...authHeader,
        ...headers,
      },
    },
  };
}

/** 解析错误信封：优先 envelope.message，缺失时回退旧 detail 形状 / 默认文案 */
async function parseError(res: Response): Promise<ApiError> {
  let message = '请求失败，请稍后重试';
  try {
    const body = (await res.json()) as Partial<ApiResponse<unknown>> & { detail?: unknown };
    if (typeof body.message === 'string' && body.message) message = body.message;
    else if (typeof body.detail === 'string') message = body.detail; // 旧格式兜底
  } catch {
    // 非 JSON 响应体，使用默认文案
  }
  return new ApiError(res.status, message);
}

/** 响应拦截：401 单飞刷新重试 → 错误信封解析 → 成功信封解包 + zod 校验 */
async function responseInterceptor<T>(
  res: Response,
  path: string,
  init: ApiRequestInit,
  dataSchema?: z.ZodType<T>,
): Promise<T> {
  if (res.status === 401 && init.auth === true && !init._retried) {
    // 单飞：并发 401 全部 await 同一个 refresh promise
    refreshPromise ??= refreshTokens().finally(() => {
      refreshPromise = null;
    });
    const ok = await refreshPromise;
    if (!ok) throw new ApiError(401, '登录已过期，请重新登录');
    return apiFetch<T>(path, { ...init, _retried: true }, dataSchema);
  }

  if (res.status === 401 && init.auth === 'optional' && !init._retried) {
    // 公开接口 + 过期 token：尝试刷新一次，失败则退化为匿名重试（公开内容仍可展示）
    refreshPromise ??= refreshTokens().finally(() => {
      refreshPromise = null;
    });
    const ok = await refreshPromise;
    if (ok) {
      return apiFetch<T>(path, { ...init, auth: true, _retried: true }, dataSchema);
    }
    // 注：refreshTokens 内部已清 token 并触发登出回调，这里静默退化为匿名
    return apiFetch<T>(path, { ...init, auth: false }, dataSchema);
  }

  if (!res.ok) throw await parseError(res);

  const json: unknown = await res.json();
  if (!dataSchema) return json as T; // 未提供 schema 时保持原行为（原始 JSON）

  const envelope = apiResponseSchema(dataSchema).safeParse(json);
  if (!envelope.success) throw new ApiError(res.status, '响应数据格式不正确，请稍后重试');
  if (envelope.data.code !== 200) {
    // 2xx 但业务码非 200：契约异常，按错误抛出
    throw new ApiError(envelope.data.code, envelope.data.message);
  }
  if (envelope.data.data === null) throw new ApiError(res.status, '响应数据缺失');
  return envelope.data.data;
}

export async function apiFetch<T>(
  path: string,
  init: ApiRequestInit = {},
  dataSchema?: z.ZodType<T>,
): Promise<T> {
  const { url, init: requestInit } = requestInterceptor(path, init);

  let res: Response;
  try {
    res = await fetch(url, requestInit);
  } catch {
    throw new ApiError(0, '网络连接失败，请稍后重试');
  }
  return responseInterceptor<T>(res, path, init, dataSchema);
}

// DEV-only 调试钩子：console 里可调用 window.__api.apiFetch 验证刷新链路
if (import.meta.env.DEV) {
  (window as unknown as { __api?: unknown }).__api = { apiFetch, refreshTokens };
}
