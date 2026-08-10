import { Outlet } from 'react-router-dom';
import BlogHeader from '../components/blog/BlogHeader';
import BlogFooter from '../components/blog/BlogFooter';
import BackToTop from '../components/blog/BackToTop';

/**
 * 博客布局
 * 所有博客相关页面共用此布局
 */
export default function BlogLayout() {
  return (
    <div className="blog-layout flex min-h-screen flex-col">
      <BlogHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <BlogFooter />
      <BackToTop />
    </div>
  );
}
