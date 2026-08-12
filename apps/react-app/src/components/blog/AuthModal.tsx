import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { isValidEmail, isValidPhone, isValidPassword } from '../../utils/validation';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface FormErrors {
  username?: string;
  password?: string;
  confirmPassword?: string;
  phone?: string;
  email?: string;
}

type AuthMode = 'login' | 'register';

/**
 * 登录/注册弹窗组件
 */
export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);

  // 切换模式时清空表单和错误
  useEffect(() => {
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setPhone('');
    setEmail('');
    setErrors({});
    setSubmitted(false);
  }, [mode]);

  // 打开时重置
  useEffect(() => {
    if (isOpen) {
      setMode('login');
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      setPhone('');
      setEmail('');
      setErrors({});
      setSubmitted(false);
    }
  }, [isOpen]);

  // Esc 关闭
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  const validateLogin = (): boolean => {
    const newErrors: FormErrors = {};
    if (!username.trim()) newErrors.username = '请输入用户名';
    if (!isValidPassword(password)) newErrors.password = '密码至少6位';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateRegister = (): boolean => {
    const newErrors: FormErrors = {};
    if (!username.trim()) newErrors.username = '请输入用户名';
    if (!isValidPassword(password)) newErrors.password = '密码至少6位';
    if (password !== confirmPassword) newErrors.confirmPassword = '两次密码不一致';
    if (!phone.trim()) {
      newErrors.phone = '请输入手机号码';
    } else if (!isValidPhone(phone)) {
      newErrors.phone = '手机号码格式不正确';
    }
    if (!email.trim()) {
      newErrors.email = '请输入邮箱';
    } else if (!isValidEmail(email)) {
      newErrors.email = '邮箱格式不正确';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = mode === 'login' ? validateLogin() : validateRegister();
    if (!valid) return;

    // TODO: 对接后端 API
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 1500);
  };

  const inputClass =
    'w-full px-4 py-2.5 rounded-lg border border-(--color-border) bg-(--color-bg) text-sm text-(--color-text) placeholder:text-(--color-muted) focus:outline-none focus:ring-2 focus:ring-(--color-primary)/30 focus:border-(--color-primary) transition-all';

  const errorClass = 'text-red-500 text-xs mt-1';

  const renderForm = () => {
    if (mode === 'login') {
      return (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              placeholder="用户名"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputClass}
            />
            {errors.username && <p className={errorClass}>{errors.username}</p>}
          </div>
          <div>
            <input
              type="password"
              placeholder="密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            {errors.password && <p className={errorClass}>{errors.password}</p>}
          </div>
          <button
            type="submit"
            className="w-full px-6 py-2.5 rounded-lg bg-(--color-primary) text-white text-sm font-medium hover:bg-(--color-primary-dark) transition-colors"
          >
            登录
          </button>
        </form>
      );
    }

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            placeholder="用户名"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={inputClass}
          />
          {errors.username && <p className={errorClass}>{errors.username}</p>}
        </div>
        <div>
          <input
            type="password"
            placeholder="密码"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          {errors.password && <p className={errorClass}>{errors.password}</p>}
        </div>
        <div>
          <input
            type="password"
            placeholder="确认密码"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass}
          />
          {errors.confirmPassword && <p className={errorClass}>{errors.confirmPassword}</p>}
        </div>
        <div>
          <input
            type="text"
            placeholder="手机号码"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputClass}
          />
          {errors.phone && <p className={errorClass}>{errors.phone}</p>}
        </div>
        <div>
          <input
            type="email"
            placeholder="邮箱"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
          {errors.email && <p className={errorClass}>{errors.email}</p>}
        </div>
        <button
          type="submit"
          className="w-full px-6 py-2.5 rounded-lg bg-(--color-primary) text-white text-sm font-medium hover:bg-(--color-primary-dark) transition-colors"
        >
          注册
        </button>
      </form>
    );
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          {/* 遮罩层 */}
          <motion.div
            className="absolute inset-0 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* 弹窗 */}
          <motion.div
            className="relative z-10 w-full max-w-md mx-4 rounded-2xl border border-(--color-border) bg-(--color-bg) p-6 shadow-2xl"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2 }}
          >
            {/* 关闭按钮 */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1 rounded-lg text-(--color-muted) hover:text-(--color-text) transition-colors"
              aria-label="关闭"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            {/* 成功提示 */}
            {submitted ? (
              <div className="py-12 text-center">
                <div className="text-4xl mb-4">✅</div>
                <h3 className="text-lg font-bold text-(--color-text) mb-2">
                  {mode === 'login' ? '登录成功！' : '注册成功！'}
                </h3>
                <p className="text-sm text-(--color-muted)">
                  {mode === 'login' ? '欢迎回来' : '账号已创建，请登录'}
                </p>
              </div>
            ) : (
              <>
                {/* tab 切换 */}
                <div className="flex mb-6 border-b border-(--color-border)">
                  <button
                    onClick={() => setMode('login')}
                    className={`flex-1 pb-3 text-sm font-medium transition-colors border-b-2 ${
                      mode === 'login'
                        ? 'border-(--color-primary) text-(--color-primary)'
                        : 'border-transparent text-(--color-muted) hover:text-(--color-text)'
                    }`}
                  >
                    登录
                  </button>
                  <button
                    onClick={() => setMode('register')}
                    className={`flex-1 pb-3 text-sm font-medium transition-colors border-b-2 ${
                      mode === 'register'
                        ? 'border-(--color-primary) text-(--color-primary)'
                        : 'border-transparent text-(--color-muted) hover:text-(--color-text)'
                    }`}
                  >
                    注册
                  </button>
                </div>

                {renderForm()}
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
