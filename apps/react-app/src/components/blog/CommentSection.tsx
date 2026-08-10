import { useState } from 'react';

/**
 * 评论区组件（静态展示）
 */
interface Comment {
  id: number;
  author: string;
  avatar: string;
  content: string;
  date: string;
  replies?: Comment[];
}

const MOCK_COMMENTS: Comment[] = [
  {
    id: 1,
    author: '张三',
    avatar: 'Z',
    content: '写得非常好！微前端架构讲得很清晰，正好我们团队最近在考虑技术选型，这篇文章帮了大忙。',
    date: '2025-06-16',
  },
  {
    id: 2,
    author: '李四',
    avatar: 'L',
    content: '请问 qiankun 的样式隔离在实际项目中表现如何？有没有遇到什么坑？',
    date: '2025-06-17',
    replies: [
      {
        id: 3,
        author: 'ZhiYun',
        avatar: 'Z',
        content:
          '目前使用 experimentalStyleIsolation 方案，大部分场景没问题。但遇到一些第三方 UI 库的弹窗组件时会有样式丢失的问题，需要用 getContainer 指定挂载节点到子应用内部。',
        date: '2025-06-17',
      },
    ],
  },
  {
    id: 4,
    author: '王五',
    avatar: 'W',
    content: '收藏了，期待更多微前端相关的分享！',
    date: '2025-06-18',
  },
];

function CommentItem({ comment, isReply = false }: { comment: Comment; isReply?: boolean }) {
  return (
    <div
      className={`${isReply ? 'ml-10 mt-3 pl-4 border-l-2 border-(--color-border)' : 'py-4 border-b border-(--color-border) last:border-b-0'}`}
    >
      <div className="flex items-start gap-3">
        {/* 头像 */}
        <div className="shrink-0 w-8 h-8 rounded-full bg-(--color-primary)/10 flex items-center justify-center text-sm font-bold text-(--color-primary)">
          {comment.avatar}
        </div>
        {/* 内容 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium text-(--color-text)">{comment.author}</span>
            {comment.author === 'ZhiYun' && (
              <span className="px-1.5 py-0.5 rounded text-xs bg-(--color-primary)/10 text-(--color-primary) font-medium">
                作者
              </span>
            )}
            <span className="text-xs text-(--color-muted)">{comment.date}</span>
          </div>
          <p className="text-sm text-(--color-text) leading-relaxed">{comment.content}</p>
        </div>
      </div>
      {/* 回复 */}
      {comment.replies?.map((reply) => (
        <CommentItem key={reply.id} comment={reply} isReply />
      ))}
    </div>
  );
}

export default function CommentSection() {
  const [comments] = useState<Comment[]>(MOCK_COMMENTS);
  const [newComment, setNewComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim()) {
      setSubmitted(true);
      setNewComment('');
    }
  };

  return (
    <section className="comment-section mt-12 pt-8 border-t border-(--color-border)">
      <h3 className="text-lg font-bold text-(--color-text) mb-6">评论 ({comments.length})</h3>

      {/* 评论列表 */}
      <div className="rounded-xl border border-(--color-border) bg-(--color-bg) px-5">
        {comments.map((comment) => (
          <CommentItem key={comment.id} comment={comment} />
        ))}
      </div>

      {/* 发表评论 */}
      <div className="mt-8">
        <h4 className="text-sm font-semibold text-(--color-text) mb-4">发表评论</h4>
        {submitted ? (
          <div className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/20 p-4 text-sm text-green-700 dark:text-green-300">
            ✅ 评论已提交，审核通过后显示。感谢你的留言！
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="昵称 *"
                required
                className="px-4 py-2.5 rounded-lg border border-(--color-border) bg-(--color-bg) text-sm text-(--color-text) placeholder:text-(--color-muted) focus:outline-none focus:ring-2 focus:ring-(--color-primary)/30 focus:border-(--color-primary) transition-all"
              />
              <input
                type="email"
                placeholder="邮箱（不会公开）"
                className="px-4 py-2.5 rounded-lg border border-(--color-border) bg-(--color-bg) text-sm text-(--color-text) placeholder:text-(--color-muted) focus:outline-none focus:ring-2 focus:ring-(--color-primary)/30 focus:border-(--color-primary) transition-all"
              />
            </div>
            <textarea
              rows={4}
              placeholder="写下你的想法... *"
              required
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-(--color-border) bg-(--color-bg) text-sm text-(--color-text) placeholder:text-(--color-muted) focus:outline-none focus:ring-2 focus:ring-(--color-primary)/30 focus:border-(--color-primary) transition-all resize-none"
            />
            <div className="flex items-center gap-4">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-(--color-primary) text-white text-sm font-medium hover:bg-(--color-primary-dark) transition-colors"
              >
                发表评论
              </button>
              <span className="text-xs text-(--color-muted">支持 Markdown 语法</span>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
