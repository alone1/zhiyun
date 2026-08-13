import { create } from 'zustand';
import { createPortal } from 'react-dom';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Icon, type IconName } from './Icon';

export type NotificationVariant = 'error' | 'success' | 'warning' | 'info';

interface NotificationOptions {
  variant?: NotificationVariant;
  /** 自动消失时间（毫秒），默认 3000 */
  duration?: number;
}

interface NotificationState {
  message: string | null;
  variant: NotificationVariant;
  notify: (message: string, opts?: NotificationOptions) => void;
  clear: () => void;
}

let timer: ReturnType<typeof setTimeout> | null = null;

const useNotificationStore = create<NotificationState>((set) => ({
  message: null,
  variant: 'info',
  notify: (message, opts) => {
    if (timer) clearTimeout(timer);
    set({ message, variant: opts?.variant ?? 'info' });
    timer = setTimeout(() => {
      timer = null;
      set({ message: null });
    }, opts?.duration ?? 3000);
  },
  clear: () => {
    if (timer) clearTimeout(timer);
    timer = null;
    set({ message: null });
  },
}));

/** 全局消息通知（顶部居中浮层，自动消失） */
export function notify(message: string, opts?: NotificationOptions) {
  useNotificationStore.getState().notify(message, opts);
}

export function notifyError(message: string) {
  notify(message, { variant: 'error' });
}

export function notifySuccess(message: string) {
  notify(message, { variant: 'success' });
}

export function notifyWarning(message: string) {
  notify(message, { variant: 'warning' });
}

const VARIANT_STYLES: Record<NotificationVariant, { icon: IconName; iconClass: string }> = {
  error: {
    icon: 'alert-circle',
    iconClass: 'text-red-500',
  },
  success: {
    icon: 'check-circle',
    iconClass: 'text-(--color-primary)',
  },
  warning: {
    icon: 'alert-triangle',
    iconClass: 'text-amber-500',
  },
  info: {
    icon: 'info',
    iconClass: 'text-(--color-muted)',
  },
};

/**
 * 全局消息通知宿主组件
 *
 * 基于 @radix-ui/react-tooltip 的受控 Tooltip 实现：
 * Provider + Root(open) + 固定隐藏 Trigger 锚点 + Portal + Content，
 * 在 App 根部挂载一次，任意位置调用 notify() 即可弹出顶部通知。
 *
 * 整个 Provider 树通过 createPortal 挂到 document.body：
 * - 固定锚点的 fixed 定位不受引用组件祖先（transform/contain 等，如 qiankun 容器）影响
 * - Content 带 z-[999]，始终浮在 AuthModal 遮罩（z-[100]）等弹层之上
 */
export function NotificationHost() {
  const message = useNotificationStore((s) => s.message);
  const variant = useNotificationStore((s) => s.variant);
  const clear = useNotificationStore((s) => s.clear);

  return createPortal(
    <Tooltip.Provider delayDuration={0}>
      <Tooltip.Root open={message !== null} onOpenChange={(open) => !open && clear()}>
        {/* 视觉隐藏的固定锚点：定位用，通知内容渲染在其下方居中 */}
        <Tooltip.Trigger asChild>
          <span aria-hidden="true" className="fixed top-4 left-1/2 h-0 w-0" />
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            side="bottom"
            align="center"
            sideOffset={8}
            className="z-999 flex items-center gap-2 rounded-lg border border-(--color-border) bg-(--color-bg) px-4 py-2.5 text-sm text-(--color-text) shadow-lg"
          >
            {/* strokeWidth 显式传 1：保持与迁移前一致（原 svg 未设 strokeWidth，SVG 默认 1） */}
            <Icon
              name={VARIANT_STYLES[variant].icon}
              strokeWidth={1}
              className={`shrink-0 ${VARIANT_STYLES[variant].iconClass}`}
            />
            <span>{message}</span>
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>,
    document.body,
  );
}
