import { Check, Flame, Trash2 } from 'lucide-react';
import { lastNDays, habitStreak } from '@/store/selectors';
import type { IHabit } from '@/lib/types';
import { cn } from '@/lib/utils';

interface HabitCardProps {
  habit: IHabit;
  today: string;
  onToggle: () => void;
  onDelete: () => void;
}

export default function HabitCard({ habit, today, onToggle, onDelete }: HabitCardProps) {
  const checkedToday = habit.checkins.includes(today);
  const streak = habitStreak(habit, today);
  const days = lastNDays(today, 14);
  const doneCount = days.filter((d) => habit.checkins.includes(d)).length;

  return (
    <div className="group rounded-lg border border-border bg-card p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{habit.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <Flame className={cn('h-3 w-3', streak > 0 ? 'text-warning' : 'opacity-40')} />
            连续 {streak} 天
          </p>
        </div>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`删除习惯 ${habit.name}`}
          className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-label={checkedToday ? `取消打卡 ${habit.name}` : `今天打卡 ${habit.name}`}
          aria-pressed={checkedToday}
          className={cn(
            'grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors',
            checkedToday
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-dashed border-muted-foreground/50 text-muted-foreground hover:border-primary hover:text-primary',
          )}
        >
          <Check className="h-4 w-4" strokeWidth={2.5} />
        </button>

        <div className="flex flex-1 items-end justify-end gap-[3px]" aria-hidden>
          {days.map((day) => (
            <span
              key={day}
              title={day}
              className={cn(
                'h-4 w-2 rounded-[2px]',
                habit.checkins.includes(day) ? 'bg-primary' : 'bg-secondary',
                day === today && 'ring-1 ring-primary/40',
              )}
            />
          ))}
        </div>
      </div>
      <p className="mt-1.5 text-right text-[10px] text-muted-foreground">
        最近 14 天打卡 {doneCount} 次
      </p>
    </div>
  );
}
