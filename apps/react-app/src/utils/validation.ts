/**
 * 表单验证工具函数
 */

/** 邮箱正则 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** 中国大陆手机号正则（1开头，第二位3-9，共11位） */
export function isValidPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone);
}

/** 密码长度 >= 6 */
export function isValidPassword(password: string): boolean {
  return password.length >= 6;
}
