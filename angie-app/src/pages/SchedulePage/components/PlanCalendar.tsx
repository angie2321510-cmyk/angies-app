import { ChevronLeft, ChevronRight } from 'lucide-react';
import { monthGrid } from '@/lib/date';
import { cn } from '@/lib/utils';

interface PlanCalendarProps {
  year: number;
  month: number;
  today: string;
  selected: string;
  hasPlan: (date: string) => boolean;
  onSelect: (date: string) => void;
  onChangeMonth: (year: number, month: number) => void;
}

const WEEKDAY_HEAD = ['一', '二', '三', '四', '五', '六', '日'];

function shift(year: number, month: number, delta: number): [number, number] {
  const d = new Date(year, month - 1 + delta, 1);
  return [d.getFullYear(), d.getMonth() + 1];
}

export default function PlanCalendar({
  year,
  month,
  today,
  selected,
  hasPlan,
  onSelect,
  onChangeMonth,
}: PlanCalendarProps) {
  const grid = monthGrid(year, month);
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}`;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="上个月"
            onClick={() => {
              const [y, m] = shift(year, month, -1);
              onChangeMonth(y, m);
            }}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[88px] text-center text-[13px] font-medium tabular-nums">
            {year} 年 {month} 月
          </span>
          <button
            type="button"
            aria-label="下个月"
            onClick={() => {
              const [y, m] = shift(year, month, 1);
              onChangeMonth(y, m);
            }}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            const [y, m] = today.split('-').map(Number);
            onChangeMonth(y, m);
            onSelect(today);
          }}
          className="rounded border border-border px-2 py-1 text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          回本月
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_HEAD.map((d) => (
          <div key={d} className="pb-1 text-center text-[10px] text-muted-foreground">
            {d}
          </div>
        ))}
        {grid.flat().map((date) => {
          const day = Number(date.slice(8, 10));
          const inMonth = date.startsWith(monthPrefix);
          const isToday = date === today;
          const isSelected = date === selected;
          return (
            <button
              key={date}
              type="button"
              aria-label={date}
              aria-pressed={isSelected}
              onClick={() => onSelect(date)}
              className={cn(
                'relative flex h-9 flex-col items-center justify-center rounded text-[12px] transition-colors',
                inMonth ? 'text-foreground' : 'text-muted-foreground/40',
                isToday && 'font-semibold text-primary',
                isSelected ? 'bg-accent font-medium text-accent-foreground' : 'hover:bg-secondary',
              )}
            >
              {day}
              {hasPlan(date) ? (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-primary" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
