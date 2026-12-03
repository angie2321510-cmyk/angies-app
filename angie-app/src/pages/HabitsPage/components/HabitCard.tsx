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
    <div className="notes-list-row group flex items-center gap-3">
      <button
        type="button"
        onClick={onToggle}
        aria-label={checkedToday ? `取消打卡 ${habit.name}` : `今天打卡 ${habit.name}`}
        aria-pressed={checkedToday}
        className={cn(
          'grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-colors',
          checkedToday
            ? 'border-[var(--notes-blue)] bg-[var(--notes-blue)] text-white'
            : 'border-[var(--notes-text-2)]/50 text-[var(--notes-text-2)] hover:border-[var(--notes-blue)] hover:text-[var(--notes-blue)]',
        )}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
      </button>

      <div className="min-w-0 flex-1">
        <p className="notes-row-title truncate">{habit.name}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--notes-text-2)]">
          <Flame
            className={cn('h-3 w-3', streak > 0 ? 'text-[var(--warning)]' : 'opacity-40')}
            strokeWidth={1.6}
          />
          连续 {streak} 天
        </p>
        <div className="mt-1.5 flex items-center gap-[2px]" aria-hidden>
          {days.map((day) => (
            <span
              key={day}
              title={day}
              className={cn(
                'h-2.5 w-[5px] rounded-[1px]',
                habit.checkins.includes(day) ? 'bg-[var(--notes-blue)]' : 'bg-[var(--muted)]',
                day === today && 'ring-1 ring-[var(--notes-blue)]/40',
              )}
            />
          ))}
        </div>
        <p className="mt-1 text-[10px] text-[var(--notes-text-2)]">
          最近 14 天打卡 {doneCount} 次
        </p>
      </div>

      <button
        type="button"
        onClick={onDelete}
        aria-label={`删除习惯 ${habit.name}`}
        className="shrink-0 rounded p-1 text-[var(--notes-text-2)] opacity-0 transition-opacity hover:text-[var(--destructive)] group-hover:opacity-100 focus:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
}
