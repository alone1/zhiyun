-- 智云 数据库初始化脚本
-- 创建默认扩展

-- UUID 生成扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 全文搜索扩展（博客搜索）
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- TODO: Phase 2 - 创建默认角色和权限
-- TODO: Phase 2 - 创建 admin 用户
