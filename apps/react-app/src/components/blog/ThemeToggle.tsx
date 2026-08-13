import { useEffect, useState } from 'react';
import { Icon } from '../ui/Icon';

/**
 * 深色/浅色模式切换按钮
 */
export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // 读取 localStorage 或系统偏好
    const stored = localStorage.getItem('theme');
    if (stored === 'dark') {
      setIsDark(true);
      document.documentElement.classList.add('night-mode');
    } else if (stored === 'light') {
      setIsDark(false);
      document.documentElement.classList.remove('night-mode');
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDark(true);
      document.documentElement.classList.add('night-mode');
    }
  }, []);

  const toggle = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('night-mode');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('night-mode');
      localStorage.setItem('theme', 'light');
    }
  };

  if (!mounted) {
    return <button className="theme-toggle-btn w-9 h-9" aria-label="切换主题" />;
  }

  return (
    <button
      onClick={toggle}
      className="theme-toggle-btn"
      aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
      title={isDark ? '切换到浅色模式' : '切换到深色模式'}
    >
      {isDark ? (
        // 太阳图标 - 浅色模式
        <Icon name="sun" className="w-5 h-5" />
      ) : (
        // 月亮图标 - 深色模式
        <Icon name="moon" className="w-5 h-5" />
      )}
    </button>
  );
}
