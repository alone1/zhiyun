/**
 * 双 token 的唯一持久化层（localStorage + 内存缓存）
 *
 * http 层直接读写本模块，Pinia store 只存 UI 状态（user/status），
 * 避免 store → api → http → store 的循环依赖。
 * 与 react-app 共用同一存储结构（同后端，qiankun 同源时天然共享登录态）。
 */

interface StoredAuth {
  accessToken: string | null;
  refreshToken: string | null;
}

const STORAGE_KEY = 'zhiyun-auth';

let cache: StoredAuth | null = null;

function read(): StoredAuth {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    cache = raw
      ? (JSON.parse(raw) as StoredAuth)
      : { accessToken: null, refreshToken: null };
  } catch {
    // 隐私模式 / qiankun 沙箱下 localStorage 不可用时降级为仅内存
    cache = { accessToken: null, refreshToken: null };
  }
  return cache;
}

function write(data: StoredAuth): void {
  cache = data;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 同上，写入失败时保持内存缓存可用
  }
}

export function getAccessToken(): string | null {
  return read().accessToken;
}

export function getRefreshToken(): string | null {
  return read().refreshToken;
}

/**
 * 整体替换 token 对。
 * 注意：后端 refresh 轮换后旧 refresh token 立即失效，必须用新对原子替换。
 */
export function setTokens(accessToken: string, refreshToken: string): void {
  write({ ...read(), accessToken, refreshToken });
}

export function clearAuth(): void {
  write({ accessToken: null, refreshToken: null });
}
