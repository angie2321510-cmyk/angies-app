import { Check, Trash2 } from 'lucide-react';
import type { IFocusTask } from '@/lib/types';
import { cn } from '@/lib/utils';

interface FocusTaskRowProps {
  task: IFocusTask;
  donePomodoros: number;
  selected: boolean;
  onSelect: () => void;
  onToggle: () => void;
  onDelete: () => void;
}

/** 学习任务行：勾完成、点标题设为当前专注任务、hover 出删除 */
export default function FocusTaskRow({
  task,
  donePomodoros,
  selected,
  onSelect,
  onToggle,
  onDelete,
}: FocusTaskRowProps) {
  return (
    <div
      className="notes-list-row group flex items-start gap-3"
      data-selected={selected ? 'true' : 'false'}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={task.done ? `取消完成 ${task.title}` : `完成 ${task.title}`}
        aria-pressed={task.done}
        className="mt-0.5 grid h-[17px] w-[17px] shrink-0 place-items-center rounded-full border transition-colors"
        style={{
          borderColor: task.done ? 'var(--notes-blue)' : 'var(--notes-text-2)',
          backgroundColor: task.done ? 'var(--notes-blue)' : 'transparent',
        }}
      >
        {task.done ? <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} /> : null}
      </button>

      <button
        type="button"
        onClick={onSelect}
        aria-label={`选择任务 ${task.title}`}
        aria-pressed={selected}
        className="min-w-0 flex-1 text-left"
      >
        <p
          className={cn(
            'notes-row-title break-words',
            task.done && 'text-[var(--notes-text-2)] line-through',
          )}
        >
          {task.title}
        </p>
        <p className="mt-1 text-[11px] text-[var(--notes-text-2)]">
          番茄 {donePomodoros}/{task.estimate}
          {selected ? ' · 正在专注这个' : ''}
        </p>
      </button>

      <button
        type="button"
        onClick={onDelete}
        aria-label={`删除任务 ${task.title}`}
        className="shrink-0 rounded p-1 text-[var(--notes-text-2)] opacity-0 transition-opacity hover:text-[var(--destructive)] group-hover:opacity-100 focus:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
}
