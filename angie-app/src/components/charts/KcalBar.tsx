import { TargetKcal } from '@/store/selectors';
import type { KcalTarget } from '@/store/selectors';
import { cn } from '@/lib/utils';

interface KcalBarProps {
  intake: number;
  /** 不传就用默认 1200–1450 */
  target?: KcalTarget;
}

export default function KcalBar({ intake, target = TargetKcal }: KcalBarProps) {
  const { min, max, scale } = target;
  const pct = Math.min(100, (intake / scale) * 100);
  const minTick = (min / scale) * 100;
  const maxTick = (max / scale) * 100;
  const over = intake > max;

  return (
    <div>
      <div className="relative pt-4">
        <div
          className="absolute top-0 -translate-x-1/2 text-[10px] tabular-nums text-muted-foreground"
          style={{ left: `${minTick}%` }}
        >
          {min}
        </div>
        <div
          className="absolute top-0 -translate-x-1/2 text-[10px] tabular-nums text-muted-foreground"
          style={{ left: `${maxTick}%` }}
        >
          {max}
        </div>

        <div
          className="relative h-3 w-full overflow-hidden rounded-full bg-secondary"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={scale}
          aria-valuenow={Math.round(intake)}
          aria-label="今日热量进度"
        >
          <div
            className={cn(
              'h-full rounded-full transition-[width] duration-300',
              over ? 'bg-warning' : 'bg-primary',
            )}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div
          className="pointer-events-none absolute bottom-0 top-0 w-px bg-border"
          style={{ left: `${minTick}%` }}
        />
        <div
          className="pointer-events-none absolute bottom-0 top-0 w-px bg-border"
          style={{ left: `${maxTick}%` }}
        />
      </div>
    </div>
  );
}
