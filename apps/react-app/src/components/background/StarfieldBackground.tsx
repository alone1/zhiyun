import { useEffect, useRef } from 'react';

export interface StarfieldBackgroundProps {
  /** 每颗星平均占据的像素面积（px²/星），越小越密；默认 4000 */
  density?: number;
  /** 流星平均生成间隔（毫秒）；默认 6000 */
  meteorIntervalMs?: number;
  /** devicePixelRatio 上限；默认 2 */
  maxDpr?: number;
  /** 总开关（如未来做打印页/低端机降级）；默认 true */
  enabled?: boolean;
}

/* ---------- 颜色工具 ---------- */
interface RGB {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): RGB | null {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const readVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// 回退色板（与 globals.css 一致，防御读不到 CSS 变量的场景如 qiankun 样式隔离）
const FALLBACK = {
  dark: { star: { r: 148, g: 163, b: 184 }, meteor: { r: 241, g: 245, b: 249 } },
  light: { star: { r: 107, g: 114, b: 128 }, meteor: { r: 17, g: 24, b: 39 } },
};

const rgbCss = (c: RGB) => `rgb(${c.r},${c.g},${c.b})`;
const rgbaCss = (c: RGB, a: number) => `rgba(${c.r},${c.g},${c.b},${a})`;
const lerpRGB = (a: RGB, b: RGB, k: number): RGB => ({
  r: a.r + (b.r - a.r) * k,
  g: a.g + (b.g - a.g) * k,
  b: a.b + (b.b - a.b) * k,
});

/* ---------- 视觉常量 ---------- */
const STAR_ALPHA_MIN = 0.2;
const STAR_ALPHA_MAX = 0.7;
const METEOR_HEAD_ALPHA = 0.55;
const TRAIL_ALPHA_FRAC = 0.35;
const MIN_STARS = 60;
const MAX_STARS = 300;
const METEOR_MIN_GAP_S = 1;
const METEOR_MAX_LIFE_S = 1.6;
const METEOR_EDGE_MARGIN = 120;

/* ---------- 粒子类型 ---------- */
interface Star {
  nx: number; // 归一化坐标 0..1，resize 后乘回宽高，位置稳定不重随机
  ny: number;
  radius: number;
  baseAlpha: number;
  w1: number; // 闪烁主频（rad/s）
  p1: number;
  w2: number; // 次谐波频率，随机相位
  p2: number;
}

interface Meteor {
  x: number; // 头部坐标（CSS px）
  y: number;
  vx: number;
  vy: number;
  trailLen: number;
  age: number;
  life: number;
  headAlpha: number;
}

/**
 * 星点闪烁 + 流星 canvas 背景：fixed 铺满视口、最底层、不拦截交互。
 * 颜色运行时读取 CSS 变量 --color-muted / --color-text，自动适配明暗主题；
 * 支持 prefers-reduced-motion 降级为静态一帧、tab 隐藏暂停、DPR 上限。
 */
export default function StarfieldBackground({
  density = 2000,
  meteorIntervalMs = 1000,
  maxDpr = 2,
  enabled = true,
}: StarfieldBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // —— 全部可变状态在闭包内（StrictMode 双挂载 / qiankun unmount 安全）——
    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars: Star[] = [];
    let meteors: Meteor[] = [];
    let curStar: RGB = { ...FALLBACK.light.star };
    let curMeteor: RGB = { ...FALLBACK.light.meteor };
    let tgtStar: RGB = { ...curStar };
    let tgtMeteor: RGB = { ...curMeteor };
    let t = 0;
    let rafId = 0;
    let running = false;
    let last = 0;
    let lastMeteorAt = -Infinity;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const darkMedia = matchMedia('(prefers-color-scheme: dark)');

    const randomStar = (): Star => ({
      nx: Math.random(),
      ny: Math.random(),
      radius: 0.5 + Math.random() * 1.1,
      baseAlpha: STAR_ALPHA_MIN + Math.random() * (STAR_ALPHA_MAX - STAR_ALPHA_MIN),
      w1: 0.3 + Math.random() * 0.9,
      p1: Math.random() * Math.PI * 2,
      w2: 0.9 + Math.random() * 1.5,
      p2: Math.random() * Math.PI * 2,
    });

    // 只增删尾部，resize 时已有星的位置与相位不变、星场不跳变
    const rebuildStars = () => {
      const count = Math.max(
        MIN_STARS,
        Math.min(MAX_STARS, Math.round((width * height) / density)),
      );
      while (stars.length < count) stars.push(randomStar());
      stars.length = count;
    };

    // prefers-reduced-motion：渲染一帧静态星场，无闪烁无流星
    const drawStaticFrame = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = rgbCss(tgtStar);
      for (const s of stars) {
        ctx.globalAlpha = s.baseAlpha * 0.8;
        ctx.beginPath();
        ctx.arc(s.nx * width, s.ny * height, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // 读计算后的 CSS 变量，天然与页面实际渲染一致（无需自行判定主题）
    const refreshColors = () => {
      tgtStar = parseHex(readVar('--color-muted')) ?? FALLBACK.light.star;
      tgtMeteor = parseHex(readVar('--color-text')) ?? FALLBACK.light.meteor;
      if (reduceMotion.matches) drawStaticFrame();
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr); // 赋值会清屏，靠归一化坐标重建
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildStars();
      if (reduceMotion.matches) drawStaticFrame();
    };

    const spawnMeteor = () => {
      const angle = ((20 + Math.random() * 20) * Math.PI) / 180; // 水平向下 20–40°
      const dir = Math.random() < 0.5 ? -1 : 1;
      const speed = (0.7 + Math.random() * 0.6) * width; // px/s
      const vx = Math.cos(angle) * speed * dir;
      const vy = Math.sin(angle) * speed;
      const x = Math.random() * width;
      const y = Math.random() * height * 0.35; // 起点限画布上部 35%
      const life = Math.min(
        METEOR_MAX_LIFE_S,
        (dir < 0 ? x + METEOR_EDGE_MARGIN : width - x + METEOR_EDGE_MARGIN) / Math.abs(vx),
      );
      meteors.push({
        x,
        y,
        vx,
        vy,
        trailLen: 70 + Math.random() * 80,
        age: 0,
        life,
        headAlpha: METEOR_HEAD_ALPHA * (0.7 + Math.random() * 0.3),
      });
      if (meteors.length > 1) meteors.shift(); // 同时最多 1 颗
    };

    const drawFrame = (now: number) => {
      if (width < 1 || height < 1) return;
      const dt = Math.min((now - last) / 1000, 0.05); // 钳制防切 tab 恢复跳变
      last = now;
      t += dt;
      const k = Math.min(1, dt * 6); // 主题切换 ~150ms 平滑过渡
      curStar = lerpRGB(curStar, tgtStar, k);
      curMeteor = lerpRGB(curMeteor, tgtMeteor, k);

      ctx.clearRect(0, 0, width, height);
      const starCss = rgbCss(curStar);
      const meteorCss = rgbCss(curMeteor);

      // 星点：双正弦乘积闪烁（频率随机不可通约，无规律"呼吸"）
      ctx.fillStyle = starCss;
      for (const s of stars) {
        const tw =
          (0.55 + 0.45 * Math.sin(t * s.w1 + s.p1)) * (0.7 + 0.3 * Math.sin(t * s.w2 + s.p2));
        ctx.globalAlpha = Math.max(0.05, s.baseAlpha * tw);
        ctx.beginPath();
        ctx.arc(s.nx * width, s.ny * height, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 流星：渐变拖尾 + 头部亮点，出界/超时回收
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.age += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const p = m.age / m.life;
        const envelope = Math.min(1, p / 0.12) * (p > 0.7 ? (1 - p) / 0.3 : 1);
        const sp = Math.hypot(m.vx, m.vy) || 1;
        const ux = m.vx / sp;
        const uy = m.vy / sp;
        const tx = m.x - ux * m.trailLen;
        const ty = m.y - uy * m.trailLen;

        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, rgbaCss(curMeteor, m.headAlpha * envelope));
        grad.addColorStop(0.5, rgbaCss(curMeteor, m.headAlpha * envelope * TRAIL_ALPHA_FRAC));
        grad.addColorStop(1, rgbaCss(curMeteor, 0));
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.globalAlpha = m.headAlpha * envelope;
        ctx.fillStyle = meteorCss;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.2, 0, Math.PI * 2);
        ctx.fill();

        if (
          p >= 1 ||
          m.x < -METEOR_EDGE_MARGIN ||
          m.x > width + METEOR_EDGE_MARGIN ||
          m.y < -METEOR_EDGE_MARGIN ||
          m.y > height + METEOR_EDGE_MARGIN
        ) {
          meteors.splice(i, 1);
        }
      }
      ctx.globalAlpha = 1;

      // 生成判定：泊松近似 + 最短间隔护栏
      if (t - lastMeteorAt > METEOR_MIN_GAP_S && Math.random() < dt / (meteorIntervalMs / 1000)) {
        spawnMeteor();
        lastMeteorAt = t;
      }
    };

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      drawFrame(now);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      rafId = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onReduceMotionChange = () => {
      if (reduceMotion.matches) {
        stop();
        drawStaticFrame();
      } else {
        start();
      }
    };

    // —— 挂载 ——
    resize();
    refreshColors();
    if (reduceMotion.matches) drawStaticFrame();
    else start();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const mo = new MutationObserver(refreshColors);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    darkMedia.addEventListener('change', refreshColors);
    reduceMotion.addEventListener('change', onReduceMotionChange);
    document.addEventListener('visibilitychange', onVisibility);

    // —— 卸载：StrictMode 二次挂载 / qiankun unmount 都会走到 ——
    return () => {
      stop();
      ro.disconnect();
      mo.disconnect();
      darkMedia.removeEventListener('change', refreshColors);
      reduceMotion.removeEventListener('change', onReduceMotionChange);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, density, meteorIntervalMs, maxDpr]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full -z-10 pointer-events-none"
      aria-hidden="true"
    />
  );
}
