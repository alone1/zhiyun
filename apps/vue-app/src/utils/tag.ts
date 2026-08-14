/**
 * el-tag 自定义色样式工具
 *
 * EP 的 el-tag `color` prop 只设置 background-color 内联样式，不碰 CSS 变量；
 * 而 effect="plain" 下边框/文字分别读 --el-tag-border-color / --el-tag-text-color，
 * 仍保持 type 默认色（固定蓝）——自定义色时必须整体控制三个 token。
 *
 * 文字固定白色，因此配合使用深色系（白字对比度 ≥ 4.5:1）：
 * 管理页 el-color-picker 的预选色见 PREDEFINED_COLORS。
 */
export function coloredTagStyle(color?: string | null): Record<string, string> {
  return color
    ? {
        '--el-tag-bg-color': color,
        '--el-tag-border-color': color,
        '--el-tag-text-color': '#ffffff',
      }
    : {};
}

/** 管理页颜色选择器的预选色板：深色系，保证白字可读（WCAG 对比度 ≥ 4.5:1） */
export const PREDEFINED_COLORS = [
  '#2563eb', // 蓝
  '#1d4ed8', // 深蓝
  '#0f766e', // 青绿
  '#047857', // 绿
  '#b45309', // 深橙
  '#b91c1c', // 深红
  '#6d28d9', // 紫
  '#be185d', // 品红
  '#334155', // 深灰
];

