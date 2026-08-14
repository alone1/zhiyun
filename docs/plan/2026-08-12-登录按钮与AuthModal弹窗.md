# 计划：BlogHeader 添加登录按钮与认证弹窗

## Context

在 [BlogHeader.tsx](apps/react-app/src/components/blog/BlogHeader.tsx) 第107行 `ThemeToggle` 后面新增一个"登录"按钮。点击后弹出模态框，支持登录/注册切换。注册需要 username、password、确认密码、phone、email 五个字段，phone 和 email 需要正则校验。

## 涉及文件

| 文件 | 操作 | 说明 |
|------|------|------|
| [BlogHeader.tsx](apps/react-app/src/components/blog/BlogHeader.tsx) | 修改 | 第107行后添加登录按钮 + 引入 AuthModal |
| `apps/react-app/src/components/blog/AuthModal.tsx` | **新建** | 登录/注册弹窗组件 |
| `apps/react-app/src/utils/validation.ts` | **新建** | 表单验证工具函数（正则） |

## 实现方案

### 1. 新建 `utils/validation.ts` — 验证函数

```ts
// 邮箱正则
export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// 中国大陆手机号正则（1开头，第二位3-9，共11位）
export const isValidPhone = (phone: string): boolean =>
  /^1[3-9]\d{9}$/.test(phone);

// 密码长度 >= 6
export const isValidPassword = (password: string): boolean =>
  password.length >= 6;
```

### 2. 新建 `AuthModal.tsx` — 登录/注册弹窗

**位置**：`apps/react-app/src/components/blog/AuthModal.tsx`

**Props**：`{ isOpen: boolean; onClose: () => void }`

**核心功能**：
- **模式切换**：`mode` state（`'login' | 'register'`），顶部 tab 按钮切换
- **登录表单**：username + password
- **注册表单**：username + password + confirmPassword + phone + email
- **表单验证**：提交时校验所有字段，错误信息内联显示在对应字段下方
  - username：非空
  - password：≥6位
  - confirmPassword：与 password 一致
  - phone：调用 `isValidPhone()` 正则校验
  - email：调用 `isValidEmail()` 正则校验
- **弹窗行为**：
  - 点击半透明遮罩层关闭（`onClick` on backdrop）
  - 点击 ✕ 按钮关闭
  - 按 Escape 键关闭
  - `framer-motion` 的 `AnimatePresence` + `motion.div` 实现淡入缩放动画（framer-motion 已安装但未使用，正好用上）
- **样式**：遵循项目 Tailwind v4 + CSS 变量风格
  - 输入框使用 `px-4 py-2.5 rounded-lg border border-(--color-border) bg-(--color-bg) text-sm ... focus:ring-2 focus:ring-(--color-primary)/30`
  - 主按钮使用 `px-6 py-2.5 rounded-lg bg-(--color-primary) text-white ... hover:bg-(--color-primary-dark)`
  - 错误提示使用红色文字 `text-red-500 text-xs mt-1`
- **登录/注册提交**：目前前端 mock，提交后显示成功提示并关闭弹窗（后续可对接 API）

### 3. 修改 `BlogHeader.tsx`

在第107行 `</ThemeToggle>` 之后、第109行移动端菜单按钮之前，添加登录按钮：

```tsx
{/* 登录按钮 */}
<button
  onClick={() => setAuthModalOpen(true)}
  className="p-2 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
  aria-label="登录"
  title="登录"
>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
       stroke="currentColor" strokeWidth={2} strokeLinecap="round"
       strokeLinejoin="round" className="w-5 h-5">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
</button>
```

同时：
- 新增 `useState`：`const [authModalOpen, setAuthModalOpen] = useState(false);`
- 引入 `import AuthModal from './AuthModal';`
- 在组件 JSX 末尾（`</header>` 之后）添加 `<AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />`

## 验证方法

1. 启动开发服务器：`cd apps/react-app && npx vite` 或项目现有的启动命令
2. 打开浏览器访问博客页面
3. 验证：
   - 登录按钮出现在 ThemeToggle 右侧
   - 点击登录按钮 → 弹窗出现（带动画）
   - 点击遮罩层 / ✕ 按钮 / 按 Escape → 弹窗关闭
   - "登录" tab 下显示 username + password 字段
   - 切换到"注册" tab → 显示 5 个字段
   - 注册时输入无效手机号/邮箱 → 提交后显示红色错误提示
   - 两次密码不一致 → 显示错误提示
   - 所有字段合法 → 提交成功提示，弹窗关闭
   - 深色模式下弹窗样式正常
