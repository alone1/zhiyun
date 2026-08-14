/**
 * 展示格式化工具
 */

/** ISO 时间 → YYYY-MM-DD HH:mm（本地时区） */
export function formatDateTime(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO 时间 → YYYY-MM-DD */
export function formatDate(iso: string | null): string {
  return formatDateTime(iso).slice(0, 10);
}
