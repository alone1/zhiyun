# 智云 FastAPI 后端 Dockerfile
# TODO: Phase 8 - 生产环境多阶段构建优化

FROM python:3.12-slim

WORKDIR /app

# 系统依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Poetry 安装
RUN pip install --no-cache-dir poetry

# 依赖层（利用 Docker 缓存）
COPY pyproject.toml poetry.lock* ./
RUN poetry config virtualenvs.create false \
    && poetry install --no-interaction --no-ansi --no-root

# 应用代码
COPY . .

EXPOSE 8800

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8800"]
