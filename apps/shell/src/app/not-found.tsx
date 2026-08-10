/**
 * 404 页面
 */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-6xl font-bold">404</h1>
      <p className="mt-4 text-lg text-[var(--color-muted)]">页面未找到</p>
      <a href="/" className="mt-8 text-[var(--color-primary)] hover:underline">
        返回首页
      </a>
    </div>
  );
}
