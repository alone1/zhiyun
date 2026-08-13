import { useEffect, useState } from 'react';
import { Icon } from '../ui/Icon';

/**
 * 返回顶部浮动按钮
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      onClick={scrollToTop}
      className={`fixed bottom-8 right-8 z-40 flex h-10 w-10 items-center justify-center rounded-full bg-(--color-primary) text-white shadow-lg transition-all duration-300 hover:bg-(--color-primary-dark) hover:shadow-xl ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
      }`}
      aria-label="返回顶部"
      title="返回顶部"
    >
      <Icon name="chevron-up" strokeWidth={2.5} className="w-4 h-4" />
    </button>
  );
}
