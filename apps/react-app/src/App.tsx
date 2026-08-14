import { Routes, Route, Link } from 'react-router-dom';
import BlogLayout from './pages/BlogLayout';
import BlogListPage from './pages/BlogListPage';
import PostPage from './pages/PostPage';
import ArchivePage from './pages/ArchivePage';
import { NotificationHost } from './components/ui/Notification';
import StarfieldBackground from './components/background/StarfieldBackground';

interface AppProps {
  globalState?: any;
}

function HomePage() {
  return (
    <div className="min-h-screen p-8">
      <header className="mb-8">
        <nav className="flex gap-4">
          <Link to="/" className="text-blue-600 hover:underline">
            首页
          </Link>
          <Link to="/portfolio" className="text-blue-600 hover:underline">
            作品集
          </Link>
          <Link to="/blog" className="text-blue-600 hover:underline">
            博客
          </Link>
        </nav>
      </header>
      <div>
        <h1 className="text-3xl font-bold">React 子应用</h1>
        <p className="mt-4 text-gray-500">作品集 / 博客 / 管理后台 — 由 React 19 + Vite 驱动</p>
      </div>
    </div>
  );
}

function PortfolioPage() {
  return (
    <div className="min-h-screen p-8">
      <h2 className="text-2xl font-bold">作品集</h2>
      <p className="mt-2 text-gray-500">TODO: Phase 4</p>
    </div>
  );
}

function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-(--color-text) mb-4">404</h1>
        <p className="text-(--color-muted) mb-8">页面未找到</p>
        <Link
          to="/"
          className="inline-block px-6 py-3 rounded-lg bg-(--color-primary) text-white hover:bg-(--color-primary-dark) transition-colors"
        >
          返回首页
        </Link>
      </div>
    </div>
  );
}

export default function App({ globalState }: AppProps) {
  return (
    <div className="min-h-screen">
      {/* 星点 + 流星背景：fixed 铺满视口、最底层、不拦截交互 */}
      <StarfieldBackground />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/portfolio" element={<PortfolioPage />} />

        {/* 博客路由 - 共享 BlogLayout 布局 */}
        <Route element={<BlogLayout />}>
          <Route path="/blog" element={<BlogListPage />} />
          <Route path="/blog/archive" element={<ArchivePage />} />
          <Route path="/blog/:slug" element={<PostPage />} />
        </Route>

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      {/* 全局消息通知（Portal 渲染，覆盖所有路由） */}
      <NotificationHost />
    </div>
  );
}
