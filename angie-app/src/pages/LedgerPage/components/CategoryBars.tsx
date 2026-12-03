import type { CategorySlice } from '@/store/selectors';
import { fmtMoney, fmtPercent } from '@/lib/format';
import EmptyState from '@/components/common/EmptyState';

interface CategoryBarsProps {
  slices: CategorySlice[];
}

export default function CategoryBars({ slices }: CategoryBarsProps) {
  if (slices.length === 0) {
    return <EmptyState title="本月还没有支出" description="记一笔支出后，这里会显示花在哪些类别上。" />;
  }

  return (
    <ul className="space-y-2.5">
      {slices.slice(0, 5).map((slice) => (
        <li key={slice.category}>
          <div className="mb-1 flex items-baseline justify-between text-[11px]">
            <span className="text-foreground">{slice.category}</span>
            <span className="tabular-nums text-muted-foreground">
              {fmtMoney(slice.amount)} · {fmtPercent(slice.ratio)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max(slice.ratio * 100, 1.5)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
