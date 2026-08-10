import { NextRequest, NextResponse } from 'next/server';

/**
 * Next.js Middleware - 路由守卫 + Token 校验
 *
 * 职责：
 * 1. 公开路由直接放行
 * 2. 受保护路由校验 Access Token
 * 3. 管理后台路由校验角色权限
 *
 * TODO: Phase 3 实现完整的 JWT 验证 + RBAC 逻辑
 */

// 公开路由（无需认证）
const PUBLIC_ROUTES = ['/login', '/register', '/', '/about', '/projects', '/blog'];

// 管理后台路由（按角色限制）
const ADMIN_ROUTES: Record<string, string[]> = {
  admin: ['/admin'],
  editor: ['/admin/blog', '/admin/projects'],
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 静态资源直接放行
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/public') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 公开路由直接放行
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // TODO: Phase 3 - 验证 Access Token
  // TODO: Phase 3 - 管理后台角色检查

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
