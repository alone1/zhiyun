#!/usr/bin/env bash
# ==========================================
# 智云 (ZhiYun) 项目初始化脚本
# ==========================================
set -e

echo "=========================================="
echo "  智云 ZhiYun - 项目初始化"
echo "=========================================="

# 1. 检查 Node.js
echo ""
echo "📦 检查 Node.js..."
node --version || { echo "❌ 请安装 Node.js >= 20"; exit 1; }

# 2. 检查 pnpm
echo ""
echo "📦 检查 pnpm..."
pnpm --version || { echo "❌ 请安装 pnpm >= 10 (npm i -g pnpm)"; exit 1; }

# 3. 安装前端依赖
echo ""
echo "📦 安装前端依赖..."
pnpm install

# 4. 检查 Python
echo ""
echo "🐍 检查 Python..."
python --version || python3 --version || { echo "❌ 请安装 Python >= 3.12"; exit 1; }

# 5. 检查 Poetry
echo ""
echo "🐍 检查 Poetry..."
poetry --version || { echo "⚠️  Poetry 未安装，跳过 Python 依赖安装"; }

# 6. 安装后端依赖
if command -v poetry &> /dev/null; then
    echo ""
    echo "🐍 安装后端依赖..."
    cd backend && poetry install && cd ..
fi

# 7. 环境变量
if [ ! -f .env ]; then
    echo ""
    echo "📝 创建 .env 文件..."
    cp .env.example .env
    echo "   ⚠️  请编辑 .env 填写实际配置"
fi

# 8. Docker
echo ""
echo "🐳 Docker Compose 可用命令:"
echo "   docker compose up -d        # 启动 PostgreSQL + Redis"
echo "   docker compose down         # 停止"

# 9. 初始化 Git Hooks
echo ""
echo "🔧 初始化 Git Hooks..."
pnpm prepare

echo ""
echo "=========================================="
echo "  ✅ 初始化完成！"
echo ""
echo "  启动开发环境:"
echo "    pnpm dev:backend            # 启动 FastAPI (需先启动 Docker)"
echo "    pnpm dev:shell              # 启动 Next.js Shell"
echo "    pnpm dev:react              # 启动 React 子应用"
echo "    pnpm dev:vue                # 启动 Vue 子应用"
echo "    pnpm dev                    # 一键启动所有应用"
echo "=========================================="
