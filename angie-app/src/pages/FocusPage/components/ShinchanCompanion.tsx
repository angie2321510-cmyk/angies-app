import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { Transition, TargetAndTransition } from 'framer-motion';
import { cn } from '@/lib/utils';
import { AWAY_LINE, FOCUS_LINES, SHINCHAN_ASSETS, STATE_META } from './shinchan-assets';
import type { ShinchanState } from './shinchan-assets';

const POSES: Record<
  ShinchanState,
  { animate: TargetAndTransition; transition: Transition }
> = {
  idle: {
    animate: { y: [0, -3, 0], rotate: [0, 1.5, 0] },
    transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
  },
  focusing: {
    animate: { y: [0, -1.5, 0] },
    transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
  },
  paused: {
    animate: { rotate: [-5, 5, -5] },
    transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
  },
  breaking: {
    animate: { y: [0, -6, 0], rotate: [0, 3, 0] },
    transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
  },
  celebrate: {
    animate: {
      y: [0, -26, 0, -14, 0],
      scale: [1, 1.12, 1, 1.06, 1],
      rotate: [0, -9, 9, -4, 0],
    },
    transition: { duration: 1.1, repeat: 2, ease: 'easeOut' },
  },
};

const CONFETTI_COLORS = ['#ff5f57', '#febc2e', '#28c840', '#007aff', '#ff9500', '#af52de'];

/** 撒花：纯 framer-motion，不引额外依赖 */
function Confetti({ celebrateKey }: { celebrateKey: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-full" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => {
        const left = 6 + ((i * 53) % 88);
        const drift = ((i * 17) % 40) - 20;
        return (
          <motion.span
            key={`${celebrateKey}-${i}`}
            className="absolute top-2 block h-1.5 w-1.5 rounded-[1px]"
            style={{ left: `${left}%`, background: CONFETTI_COLORS[i % CONFETTI_COLORS.length] }}
            initial={{ y: 0, opacity: 1, rotate: 0 }}
            animate={{ y: [0, 46 + (i % 4) * 10], x: [0, drift, drift * 0.6], opacity: [1, 1, 0], rotate: 240 }}
            transition={{ duration: 1.5, delay: (i % 6) * 0.07, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}

/** 没有素材时的 SVG 占位：粗眉毛 + 圆脸 + 红上衣，按状态换姿势 */
function PlaceholderFigure({ state }: { state: ShinchanState }) {
  const atDesk = state === 'focusing';
  const handsUp = state === 'celebrate';
  const eating = state === 'breaking';
  const tilted = state === 'paused';

  return (
    <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label="蜡笔小新">
      {/* 腿 + 鞋 */}
      <rect x="48" y="90" width="9" height="16" rx="4" fill="#f6c04a" />
      <rect x="63" y="90" width="9" height="16" rx="4" fill="#f6c04a" />
      <ellipse cx="51" cy="108" rx="8" ry="4" fill="#2b1b12" />
      <ellipse cx="69" cy="108" rx="8" ry="4" fill="#2b1b12" />

      <g transform={tilted ? 'rotate(-7 60 66)' : undefined}>
        {/* 红上衣 */}
        <path d="M40 61h40v33a6 6 0 0 1-6 6H46a6 6 0 0 1-6-6z" fill="#e0362c" />

        {/* 手臂 */}
        {handsUp ? (
          <>
            <rect x="30" y="58" width="8" height="22" rx="4" fill="#e0362c" transform="rotate(-38 34 68)" />
            <rect x="82" y="58" width="8" height="22" rx="4" fill="#e0362c" transform="rotate(38 86 68)" />
            <circle cx="27" cy="55" r="4.5" fill="#fbd7b0" />
            <circle cx="93" cy="55" r="4.5" fill="#fbd7b0" />
          </>
        ) : eating ? (
          <>
            <rect x="30" y="64" width="8" height="18" rx="4" fill="#e0362c" transform="rotate(-24 34 72)" />
            <rect x="82" y="64" width="8" height="18" rx="4" fill="#e0362c" transform="rotate(24 86 72)" />
            <circle cx="29" cy="84" r="6" fill="#a9713f" />
            <circle cx="27.5" cy="82.5" r="1.2" fill="#5d3a1f" />
            <circle cx="31" cy="82.5" r="1.2" fill="#5d3a1f" />
          </>
        ) : (
          <>
            <rect x="32" y="64" width="8" height="18" rx="4" fill="#e0362c" transform="rotate(-12 36 72)" />
            <rect x="80" y="64" width="8" height="18" rx="4" fill="#e0362c" transform="rotate(12 84 72)" />
          </>
        )}

        {/* 头 */}
        <circle cx="60" cy="38" r="25" fill="#fbd7b0" />
        {/* 头发 */}
        <path d="M35 35c2-14 13-22 25-22s23 8 25 22c-8-6-17-9-25-9s-17 3-25 9z" fill="#2b1b12" />
        {/* 粗眉毛 */}
        <rect x="40" y="30" width="12" height="4.6" rx="2.3" fill="#2b1b12" transform="rotate(-7 46 32)" />
        <rect x="68" y="30" width="12" height="4.6" rx="2.3" fill="#2b1b12" transform="rotate(7 74 32)" />
        {/* 眼睛 */}
        <ellipse cx="48" cy="41" rx="3" ry="3.6" fill="#2b1b12" />
        <ellipse cx="72" cy="41" rx="3" ry="3.6" fill="#2b1b12" />
        {/* 腮红 */}
        <circle cx="41" cy="48" r="4" fill="#f7a6a0" opacity="0.5" />
        <circle cx="79" cy="48" r="4" fill="#f7a6a0" opacity="0.5" />
        {/* 嘴 */}
        {state === 'celebrate' || state === 'breaking' ? (
          <path d="M54 50q6 8 12 0" stroke="#2b1b12" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        ) : state === 'paused' ? (
          <ellipse cx="60" cy="51" rx="3" ry="3.6" fill="#2b1b12" />
        ) : (
          <path d="M55 50q5 5 10 0" stroke="#2b1b12" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        )}
      </g>

      {/* 书桌 + 摊开的书（专注时） */}
      {atDesk ? (
        <>
          <rect x="26" y="86" width="68" height="5" rx="2.5" fill="#d7b48f" />
          <rect x="46" y="78" width="28" height="8" rx="2" fill="#fff8e6" stroke="#e0d5bd" strokeWidth="1" />
          <path d="M60 78v8" stroke="#e0d5bd" strokeWidth="1" />
        </>
      ) : null}
    </svg>
  );
}

interface ShinchanCompanionProps {
  state: ShinchanState;
  /** 每完成一个番茄 +1，用来重放庆祝动画 */
  celebrateKey?: number;
  /** 当前专注的任务名，有就顺带说一句 */
  taskTitle?: string | null;
}

export default function ShinchanCompanion({
  state,
  celebrateKey = 0,
  taskTitle,
}: ShinchanCompanionProps) {
  const [extra, setExtra] = useState<string | null>(null);
  const [away, setAway] = useState(false);
  const lineRef = useRef(0);

  // 专注期间每隔 60–120 秒冒一句；状态一变就重新计时
  useEffect(() => {
    if (state !== 'focusing') return;
    let timer = 0;
    const schedule = () => {
      const delay = 60_000 + Math.random() * 60_000;
      timer = window.setTimeout(() => {
        lineRef.current = (lineRef.current + 1) % FOCUS_LINES.length;
        setExtra(FOCUS_LINES[lineRef.current]);
        schedule();
      }, delay);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [state]);

  // 专注时切走标签页 → 小新喊你回来
  useEffect(() => {
    const onVisibility = () => {
      setAway(document.visibilityState === 'hidden' || document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const meta = STATE_META[state];
  const bubble =
    state === 'focusing' && away ? AWAY_LINE : state === 'focusing' && extra ? extra : meta.line;
  const asset = SHINCHAN_ASSETS[state];
  const pose = POSES[state];

  return (
    <section
      aria-label="蜡笔小新陪伴"
      data-state={state}
      className="flex flex-col items-center gap-3 sm:flex-row sm:items-end sm:gap-4"
    >
      <div className="relative shrink-0">
        {state === 'celebrate' ? <Confetti celebrateKey={celebrateKey} /> : null}
        <motion.div
          key={`${state}-${celebrateKey}`}
          className="h-[104px] w-[104px]"
          animate={pose.animate}
          transition={pose.transition}
        >
          {asset ? (
            <img src={asset.src} alt={asset.alt} className="h-full w-full object-contain" />
          ) : (
            <PlaceholderFigure state={state} />
          )}
        </motion.div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[var(--notes-text)]">小新</span>
          <span
            data-testid="shinchan-state"
            className={cn(
              'rounded-full px-1.5 py-px text-[10px] leading-4',
              state === 'celebrate' || state === 'focusing'
                ? 'bg-[var(--notes-blue-bg)] text-[var(--notes-blue)]'
                : 'bg-[var(--notes-field)] text-[var(--notes-text-2)]',
            )}
          >
            {meta.label}
          </span>
        </div>

        <div className="relative">
          <span className="absolute -left-[5px] top-4 hidden h-2 w-2 rotate-45 border-b border-l border-[var(--notes-sep)] bg-[var(--card)] sm:block" />
          <span className="absolute -top-[5px] left-5 h-2 w-2 rotate-45 border-l border-t border-[var(--notes-sep)] bg-[var(--card)] sm:hidden" />
          <motion.p
            key={bubble}
            role="status"
            aria-live="polite"
            data-testid="shinchan-bubble"
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="rounded-[10px] border border-[var(--notes-sep)] bg-[var(--card)] px-2.5 py-2 text-[12px] leading-relaxed text-[var(--notes-text)]"
          >
            {bubble}
          </motion.p>
        </div>

        {state === 'focusing' && taskTitle ? (
          <p className="mt-1.5 truncate text-[11px] text-[var(--notes-text-2)]">
            陪你啃：{taskTitle}
          </p>
        ) : null}
      </div>
    </section>
  );
}
