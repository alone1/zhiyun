import { Routes, Route, Link } from 'react-router-dom';

interface AppProps {
  globalState?: any;
}

export default function App({ globalState }: AppProps) {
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

      <Routes>
        <Route
          path="/"
          element={
            <div>
              <h1 className="text-3xl font-bold">React 子应用</h1>
              <p className="mt-4 text-gray-500">
                作品集 / 博客 / 管理后台 — 由 React 19 + Vite 驱动
              </p>
            </div>
          }
        />
        <Route
          path="/portfolio"
          element={<div><h2 className="text-2xl font-bold">作品集</h2><p className="mt-2 text-gray-500">TODO: Phase 4</p></div>}
        />
        <Route
          path="/blog"
          element={<div><h2 className="text-2xl font-bold">博客</h2><p className="mt-2 text-gray-500">TODO: Phase 4</p></div>}
        />
      </Routes>
    </div>
  );
}
