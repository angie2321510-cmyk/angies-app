import { useState } from 'react';
import { Bell, Check, Pencil, Trash2, X } from 'lucide-react';
import type { ITodo, ReminderInput, TodoCategory } from '@/lib/types';
import { formatReminderTime, repeatLabel } from '@/lib/reminders';
import ReminderEditor from '@/pages/TodoPage/components/ReminderEditor';
import { cn } from '@/lib/utils';
import { dueLabel, isOverdue } from '@/pages/TodoPage/todo-utils';

interface TodoRowProps {
  todo: ITodo;
  today: string;
  /** 当前可选的分类清单（用户自己维护） */
  categories: string[];
  onToggle: () => void;
  onUpdate: (patch: Partial<Pick<ITodo, 'title' | 'dueDate' | 'category'>>) => void;
  onDelete: () => void;
  onAddReminder: (input: ReminderInput) => void;
  onReplaceReminder: (reminderId: string, input: ReminderInput) => void;
  onRemoveReminder: (reminderId: string) => void;
  /** 从通知点进来时，短暂高亮这一行 */
  highlight?: boolean;
}

export default function TodoRow({
  todo,
  today,
  categories,
  onToggle,
  onUpdate,
  onDelete,
  onAddReminder,
  onReplaceReminder,
  onRemoveReminder,
  highlight = false,
}: TodoRowProps) {
  const [editing, setEditing] = useState(false);
  const [editingReminder, setEditingReminder] = useState(false);
  const [title, setTitle] = useState(todo.title);
  const [dueDate, setDueDate] = useState(todo.dueDate ?? '');
  const [category, setCategory] = useState<TodoCategory>(todo.category);

  // 自己这条的分类不在清单里时也要能选回来
  const options = categories.includes(todo.category)
    ? categories
    : [todo.category, ...categories];

  const overdue = isOverdue(todo.dueDate, today);
  const dueText = dueLabel(todo.dueDate, today);
  const reminders = todo.reminders ?? [];
  const firstReminder = reminders[0] ?? null;

  const save = () => {
    if (!title.trim()) return;
    const nextCategory = options.includes(category) ? category : todo.category;
    onUpdate({ title: title.trim(), dueDate: dueDate || null, category: nextCategory });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="rounded-md border border-border bg-background p-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="编辑待办标题"
            className="h-8 min-w-[160px] flex-1 rounded border border-border bg-card px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label="编辑截止日期"
            className="h-8 rounded border border-border bg-card px-2 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as TodoCategory)}
            aria-label="编辑类别"
            className="h-8 rounded border border-border bg-card px-2 text-sm"
          >
            {options.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={save}
            className="rounded p-1.5 text-primary hover:bg-secondary"
            aria-label="保存"
          >
            <Check className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setTitle(todo.title);
              setDueDate(todo.dueDate ?? '');
              setCategory(todo.category);
            }}
            className="rounded p-1.5 text-muted-foreground hover:bg-secondary"
            aria-label="取消编辑"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div
        id={`todo-${todo.id}`}
        className="notes-list-row group flex items-start gap-3 transition-colors duration-500"
        style={{ backgroundColor: highlight ? 'var(--notes-blue-bg)' : undefined }}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-label={todo.done ? `取消完成 ${todo.title}` : `完成 ${todo.title}`}
          aria-pressed={todo.done}
          className="mt-0.5 grid h-[17px] w-[17px] shrink-0 place-items-center rounded-full border transition-colors"
          style={{
            borderColor: todo.done ? 'var(--notes-blue)' : 'var(--notes-text-2)',
            backgroundColor: todo.done ? 'var(--notes-blue)' : 'transparent',
          }}
        >
          {todo.done ? <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} /> : null}
        </button>

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'notes-row-title break-words',
              todo.done && 'text-[var(--notes-text-2)] line-through',
            )}
          >
            {todo.title}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--notes-text-2)]">
            <span>{todo.category}</span>
            <span className="opacity-50">·</span>
            <span className={cn(overdue && !todo.done && 'font-medium text-[var(--warning)]')}>
              {dueText}
            </span>
            {firstReminder && !todo.done ? (
              <button
                type="button"
                onClick={() => setEditingReminder(true)}
                aria-label={`修改 ${todo.title} 的提醒`}
                className="ml-0.5 inline-flex items-center gap-1 rounded-full bg-[var(--notes-blue-bg)] px-1.5 py-[1px] text-[10.5px] font-medium text-[var(--notes-blue)]"
              >
                <Bell className="h-2.5 w-2.5" strokeWidth={2} />
                {formatReminderTime(firstReminder.triggerAt)}
                {firstReminder.repeat.type !== 'none'
                  ? ` · ${repeatLabel(firstReminder.repeat)}`
                  : ''}
                {reminders.length > 1 ? ` +${reminders.length - 1}` : ''}
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={() => setEditingReminder(true)}
            aria-label={`给 ${todo.title} 设提醒`}
            className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[var(--notes-blue)]"
          >
            <Bell className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`编辑 ${todo.title}`}
            className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[var(--notes-text)]"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`删除 ${todo.title}`}
            className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[var(--destructive)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {editingReminder ? (
        <div className="px-3.5 pb-2 pt-1">
          <ReminderEditor
            initial={firstReminder}
            onSave={(input) => {
              if (firstReminder) onReplaceReminder(firstReminder.id, input);
              else onAddReminder(input);
              setEditingReminder(false);
            }}
            onRemove={
              firstReminder
                ? () => {
                    onRemoveReminder(firstReminder.id);
                    setEditingReminder(false);
                  }
                : undefined
            }
            onCancel={() => setEditingReminder(false)}
          />
        </div>
      ) : null}
    </>
  );
}
