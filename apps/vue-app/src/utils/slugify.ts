/**
 * 标题 → slug 生成
 *
 * 仅保留小写字母/数字/连字符；中文等非 ASCII 字符会被移除，
 * 结果为空时回退 `post-` + 时间戳（服务端唯一性由 409 兜底）。
 */
export function slugify(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // 连续非字母数字 → 单连字符
    .replace(/^-+|-+$/g, ''); // 去首尾连字符
  return slug || `post-${Date.now()}`;
}
