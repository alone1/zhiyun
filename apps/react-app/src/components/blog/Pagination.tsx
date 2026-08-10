import { Link, useSearchParams } from 'react-router-dom';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
}

/**
 * 分页组件
 * 使用 useSearchParams 保留当前分类/标签过滤参数
 */
export default function Pagination({ currentPage, totalPages }: PaginationProps) {
  const [searchParams] = useSearchParams();

  if (totalPages <= 1) return null;

  const pages: (number | 'dots')[] = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      pages.push(i);
    } else if (pages[pages.length - 1] !== 'dots') {
      pages.push('dots');
    }
  }

  /** 构建保留现有过滤参数的分页链接 */
  const buildPageUrl = (page: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('page', String(page));
    return `?${newParams.toString()}`;
  };

  return (
    <nav className="flex items-center justify-center gap-1.5 mt-12" aria-label="分页导航">
      {/* 上一页 */}
      {currentPage > 1 ? (
        <Link
          to={buildPageUrl(currentPage - 1)}
          className="px-3 py-2 rounded-lg text-sm text-(--color-muted) hover:text-(--color-text) hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </Link>
      ) : (
        <span className="px-3 py-2 rounded-lg text-sm text-(--color-border)">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </span>
      )}

      {/* 页码 */}
      {pages.map((page, idx) =>
        page === 'dots' ? (
          <span key={`dots-${idx}`} className="px-2 text-(--color-muted)">
            ...
          </span>
        ) : (
          <Link
            key={page}
            to={buildPageUrl(page)}
            className={`w-9 h-9 flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
              page === currentPage
                ? 'bg-(--color-primary) text-white'
                : 'text-(--color-muted) hover:text-(--color-text) hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {page}
          </Link>
        )
      )}

      {/* 下一页 */}
      {currentPage < totalPages ? (
        <Link
          to={buildPageUrl(currentPage + 1)}
          className="px-3 py-2 rounded-lg text-sm text-(--color-muted) hover:text-(--color-text) hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </Link>
      ) : (
        <span className="px-3 py-2 rounded-lg text-sm text-(--color-border)">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </span>
      )}
    </nav>
  );
}
