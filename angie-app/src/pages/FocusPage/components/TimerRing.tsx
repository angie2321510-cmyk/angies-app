interface TimerRingProps {
  /** 已走过的比例 0–1 */
  progress: number;
  timeText: string;
  modeLabel: string;
  subLabel: string;
}

const SIZE = 232;
const RADIUS = 104;
const STROKE = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** 番茄钟的圆环：底色一圈，蓝色进度按比例收缩 */
export default function TimerRing({ progress, timeText, modeLabel, subLabel }: TimerRingProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  return (
    <div className="relative" style={{ width: SIZE, height: SIZE }}>
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={`${modeLabel} 剩余 ${timeText}`}
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--notes-sep)"
          strokeWidth={STROKE}
        />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="var(--notes-blue)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * clamped}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          style={{ transition: 'stroke-dashoffset 0.4s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p
          data-testid="focus-time"
          className="text-[42px] font-semibold leading-none tracking-tight tabular-nums text-[var(--notes-text)]"
        >
          {timeText}
        </p>
        <p className="mt-2 text-[12px] font-medium text-[var(--notes-blue)]">{modeLabel}</p>
        <p className="mt-0.5 text-[11px] text-[var(--notes-text-2)]">{subLabel}</p>
      </div>
    </div>
  );
}
