/** @type {import('@commitlint/types').UserConfig} */
module.exports = {
  // 继承官方通用约定式提交预设规则
  extends: ["@commitlint/config-conventional"],
  
  // 自定义校验规则
  rules: {
    // 1. 提交类型必须在指定枚举范围内
    "type-enum": [
      2, // 规则等级：2代表错误，不满足直接阻断提交
      "always",
      [
        "feat",     // 新功能（Feature），对应语义化版本 MINOR 升级
        "fix",      // 修复Bug，对应语义化版本 PATCH 升级
        "docs",     // 仅文档类变更（README、API文档等）
        "style",    // 代码格式调整（空格、缩进、分号等，不影响逻辑）
        "refactor", // 代码重构，既不新增功能也不修复Bug
        "perf",     // 性能优化类变更
        "test",     // 测试用例新增/修改
        "build",    // 构建系统、外部依赖变更（webpack、npm、maven等）
        "ci",       // CI/CD 配置文件、脚本变更
        "chore",    // 其他杂项变更（依赖版本更新、工具配置调整等）
        "revert"    // 回退历史提交
      ]
    ],
    
    // 2. 提交类型必须为全小写
    "type-case": [2, "always", "lower-case"],
    
    // 3. 提交类型不能为空
    "type-empty": [2, "never"],
    
    // 4. 提交作用域（scope）允许为空，若填写则必须为全小写
    "scope-case": [2, "always", "lower-case"],
    
    // 5. 提交主题（subject）不能为空
    "subject-empty": [2, "never"],
    
    // 6. 提交主题禁止以句号结尾
    "subject-full-stop": [2, "never", "."],
    
    // 7. 提交主题最大长度限制为100字符，避免过长
    "subject-max-length": [2, "always", 100],
    
    // 8. 提交主题首字母禁止大写，保持格式统一
    "subject-case": [2, "never", ["upper-case"]],
    
    // 9. 提交消息头部（Header）总长度最大限制为120字符
    "header-max-length": [2, "always", 120],
    
    // 10. 提交正文（body）前必须保留空行，保证排版可读性
    "body-leading-blank": [2, "always"],
    
    // 11. 提交尾部（footer）前必须保留空行，保证排版可读性
    "footer-leading-blank": [2, "always"],
  },

  // 忽略特殊场景的校验，比如revert开头的回退提交可放行
  ignores: [(commit) => commit.startsWith("Revert ")]
}
