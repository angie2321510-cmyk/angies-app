import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { TODO_CATEGORIES } from '@/lib/types';
import type { ITodo, TodoCategory } from '@/lib/types';
import { cn } from '@/lib/utils';
import { dueLabel, isOverdue } from '@/pages/TodoPage/todo-utils';

interface TodoRowProps {
  todo: ITodo;
  today: string;
  onToggle: () => void;
  onUpdate: (patch: Partial<Pick<ITodo, 'title' | 'dueDate' | 'category'>>) => void;
  onDelete: () => void;
}

export default function TodoRow({ todo, today, onToggle, onUpdate, onDelete }: TodoRowProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(todo.title);
  const [dueDate, setDueDate] = useState(todo.dueDate ?? '');
  const [category, setCategory] = useState<TodoCategory>(todo.category);

  const overdue = isOverdue(todo.dueDate, today);
  const dueText = dueLabel(todo.dueDate, today);

  const save = () => {
    if (!title.trim()) return;
    onUpdate({ title: title.trim(), dueDate: dueDate || null, category });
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
            {TODO_CATEGORIES.map((c) => (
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
    <div className="group flex items-start gap-3 rounded-md px-2 py-2 transition-colors hover:bg-secondary/60">
      <button
        type="button"
        onClick={onToggle}
        aria-label={todo.done ? `取消完成 ${todo.title}` : `完成 ${todo.title}`}
        aria-pressed={todo.done}
        className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors"
        style={{
          borderColor: todo.done ? 'var(--primary)' : 'var(--muted-foreground)',
          backgroundColor: todo.done ? 'var(--primary)' : 'transparent',
        }}
      >
        {todo.done ? <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} /> : null}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'break-words text-sm leading-6',
            todo.done ? 'text-muted-foreground line-through' : 'text-foreground',
          )}
        >
          {todo.title}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="rounded bg-secondary px-1.5 py-0.5">{todo.category}</span>
          <span className={cn(overdue && !todo.done && 'font-medium text-warning')}>{dueText}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          onClick={() => setEditing(true)}
          aria-label={`编辑 ${todo.title}`}
          className="rounded p-1.5 text-muted-foreground hover:bg-background hover:text-foreground"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`删除 ${todo.title}`}
          className="rounded p-1.5 text-muted-foreground hover:bg-background hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
