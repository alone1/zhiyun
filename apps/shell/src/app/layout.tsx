import type { Metadata } from 'next';
// @ts-ignore: allow side-effect CSS import without module declaration
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '智云 - 全栈工程师个人作品集',
    template: '%s | 智云',
  },
  description: '全栈工程师个人作品集，展示项目作品、技术博客与技能积累。',
  keywords: ['全栈', 'React', 'Vue', 'Python', 'FastAPI', '个人博客'],
  authors: [{ name: 'ZhiYun' }],
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: '智云',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="min-h-screen bg-(--color-bg) text-(--color-text) antialiased">
        {/* TODO: Providers (Auth, Query, Theme) */}
        {/* TODO: Header */}
        <main>{children}</main>
        {/* TODO: Footer */}
      </body>
    </html>
  );
}
