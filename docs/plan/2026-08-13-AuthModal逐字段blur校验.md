# AuthModal 改为逐字段 blur 校验

## Context

当前 [AuthModal.tsx](apps/react-app/src/components/blog/AuthModal.tsx) 只在提交时（[第87-108行](apps/react-app/src/components/blog/AuthModal.tsx#L87-L108)）一次性校验全部字段，用户点提交后所有错误同时出现，体验不好。需求：每个输入框在 **blur（失焦）** 时单独校验并显示该字段错误。已与用户确认：**提交时保留全量校验作为兜底**（防止自动填充/未失焦直接提交绕过校验），错误提示文本不变。

复用 [validation.ts](apps/react-app/src/utils/validation.ts) 中现有的 `isValidEmail` / `isValidPhone` / `isValidPassword`。

## 修改方案（仅改 AuthModal.tsx）

### 1. 抽取逐字段校验函数

在 `validateLogin` 位置替换为一组单字段校验函数（返回 `string | undefined`，undefined = 通过），错误文案与现有一致：

- `validateUsername(v)` — 空 → `'请输入用户名'`
- `validatePassword(v)` — `!isValidPassword(v)` → `'密码至少6位'`
- `validateConfirmPassword(v)` — `v !== password` → `'两次密码不一致'`（保持现状：双方都为空不报错）
- `validatePhone(v)` — 空 → `'请输入手机号码'`；格式错 → `'手机号码格式不正确'`
- `validateEmail(v)` — 空 → `'请输入邮箱'`；格式错 → `'邮箱格式不正确'`

### 2. blur 与 onChange 处理函数

```tsx
const handleBlur = (field: keyof FormErrors) => {
  setErrors((prev) => ({ ...prev, [field]: /* 对应校验函数(当前值) */ }));
};
const clearError = (field: keyof FormErrors) => {
  setErrors((prev) => {
    if (!prev[field]) return prev;
    const next = { ...prev };
    delete next[field];
    return next;
  });
};
```

### 3. 绑定到各输入框

- 登录表单：用户名、密码
- 注册表单：用户名、密码、确认密码、手机号码、邮箱

每个输入框加 `onBlur={() => handleBlur('xxx')}`；每个 `onChange` 里在 set 值后追加 `clearError('xxx')`（输入时立即消掉该字段错误）。

### 4. 联动细节

- 注册表单中**密码** blur 时：除校验密码本身，若 `confirmPassword` 非空则同时重校验确认密码（用户改密码后确认密码的错误不能停留在旧状态）。
- 登录表单无 phone/email/confirmPassword 字段，对应校验函数只在注册模式调用。

### 5. 提交兜底

`validateLogin` / `validateRegister` 保留，但改为**复用上述单字段校验函数**拼装全量错误（如 `validateLogin` = username + password 两项），逻辑不变、文案唯一来源。`handleSubmit` 流程不变。

### 6. 不改动的部分

- `errors` state、错误展示 `<p className={errorClass}>`、`FormErrors` 接口结构均不变
- 校验规则与错误文案完全不变
- 模式切换/打开时重置 `errors` 的 effect 不变

## 验证

1. `cd apps/react-app && pnpm dev`，打开博客页点「登录/注册」。
2. 逐个字段输入非法值后点击其他区域（blur），确认该字段错误立即出现、其他字段不受影响。
3. 输入过程中确认当前字段错误消失；修正后 blur 错误不再出现。
4. 注册表单：确认密码失焦报"两次密码不一致"后，修改密码并失焦，确认密码错误自动重校验。
5. 不碰任何字段直接点提交：仍全量校验（兜底生效）。
6. 全部合法时提交正常，登录/注册行为与之前一致。
