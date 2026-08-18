import { useEffect, useId, useState, type ReactNode } from 'react';

/** 无图时的渐变占位 SVG 配置 */
const FALLBACKS = {
  default: {
    viewBox: [400, 225] as const,
    fontSize: 48,
    textY: 120,
    stops: [
      { offset: '0%', color: 'var(--color-primary)', opacity: 0.15 },
      { offset: '100%', color: 'var(--color-primary)', opacity: 0.05 },
    ],
  },
  featured: {
    viewBox: [400, 300] as const,
    fontSize: 56,
    textY: 160,
    stops: [
      { offset: '0%', color: 'var(--color-primary)', opacity: 0.2 },
      { offset: '100%', color: '#7c3aed', opacity: 0.1 },
    ],
  },
} as const;

interface PostCoverProps {
  /** 封面图 URL，为空时渲染渐变占位图 */
  coverImage?: string | null;
  /** 标题：用作图片 alt，也是无图时占位文字的兜底 */
  title: string;
  /** 无图时占位 SVG 的文字，默认取标题前两个字 */
  fallbackText?: string;
  /** 样式变体：default 为博客卡片风格，featured 为精选大卡片风格 */
  variant?: 'default' | 'featured';
  /** 追加到容器上的样式类（尺寸、圆角、外边距等） */
  className?: string;
  /** 叠加在封面上的内容（分类、精选等标签） */
  children?: ReactNode;
}

/**
 * 文章封面图组件：有图渲染图片，无图渲染渐变占位 SVG。
 *
 * 用于博客卡片与文章详情页；渐变 id 用 useId 保证单页多个实例互不冲突。
 */
export default function PostCover({
  coverImage,
  title,
  fallbackText = title.slice(0, 2),
  variant = 'default',
  className = '',
  children,
}: PostCoverProps) {
  // SVG 的 id 不能含冒号（useId 返回形如 :r0:）
  const gradId = useId().replace(/:/g, '');
  const fallback = FALLBACKS[variant];
  // 图片加载失败时回退到占位 SVG；coverImage 变化时重置，避免切换封面后仍显示旧的失败态
  const [imgBroken, setImgBroken] = useState(false);
  useEffect(() => setImgBroken(false), [coverImage]);

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${
        variant === 'featured'
          ? 'bg-linear-to-br from-(--color-primary)/20 to-purple-500/10'
          : 'aspect-video bg-linear-to-br from-(--color-primary)/10 to-(--color-primary)/5'
      } ${className}`}
    >
      {coverImage && !imgBroken ? (
        <img
          src={coverImage}
          alt={title}
          className="w-full h-full object-cover"
          onError={() => setImgBroken(true)}
        />
      ) : (
        <svg
          viewBox={`0 0 ${fallback.viewBox[0]} ${fallback.viewBox[1]}`}
          className="w-full h-full"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            width={fallback.viewBox[0]}
            height={fallback.viewBox[1]}
            fill={`url(#${gradId})`}
          />
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2={fallback.viewBox[0]} y2={fallback.viewBox[1]}>
              {fallback.stops.map((stop) => (
                <stop
                  key={stop.offset}
                  offset={stop.offset}
                  stopColor={stop.color}
                  stopOpacity={stop.opacity}
                />
              ))}
            </linearGradient>
          </defs>
          <text
            x={fallback.viewBox[0] / 2}
            y={fallback.textY}
            textAnchor="middle"
            fill="var(--color-primary)"
            fillOpacity="0.3"
            fontSize={fallback.fontSize}
            fontWeight="bold"
          >
            {fallbackText}
          </text>
        </svg>
      )}
      {children}
    </div>
  );
}
