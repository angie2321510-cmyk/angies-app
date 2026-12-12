import { useState } from 'react';
import { Bell, Plus, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { TodoCategory, TodoInput, ReminderInput } from '@/lib/types';
import { formatReminderTime, repeatLabel } from '@/lib/reminders';
import ReminderEditor from '@/pages/TodoPage/components/ReminderEditor';
import { cn } from '@/lib/utils';

interface TodoFormProps {
  today: string;
  /** 当前可选的分类清单（用户自己维护） */
  categories: string[];
  onAdd: (input: TodoInput, reminder?: ReminderInput) => void;
}

export default function TodoForm({ today, categories, onAdd }: TodoFormProps) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(today);
  const [category, setCategory] = useState<TodoCategory>(categories[0] ?? '其他');
  const [reminder, setReminder] = useState<ReminderInput | null>(null);
  const [editingReminder, setEditingReminder] = useState(false);

  const active = categories.includes(category) ? category : (categories[0] ?? '其他');

  const submit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd({ title: trimmed, dueDate: dueDate || null, category: active }, reminder ?? undefined);
    setTitle('');
    setReminder(null);
    setEditingReminder(false);
  };

  return (
    <div className="space-y-2">
      <form
        aria-label="新建待办"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="要做什么？回车即添加"
          aria-label="待办标题"
          className="h-9 min-w-[200px] flex-1 border-border bg-background"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          aria-label="截止日期"
          className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
        <button
          type="button"
          onClick={() => setEditingReminder((v) => !v)}
          aria-label="设置提醒"
          aria-pressed={editingReminder || reminder !== null}
          className={cn(
            'grid h-9 w-9 place-items-center rounded-md border transition-colors',
            reminder
              ? 'border-[var(--notes-blue)] text-[var(--notes-blue)]'
              : 'border-border text-muted-foreground hover:text-foreground',
          )}
        >
          <Bell className="h-4 w-4" strokeWidth={1.6} />
        </button>
        <div className="flex overflow-hidden rounded-md border border-border" role="group" aria-label="选择类别">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'px-2.5 py-1.5 text-xs transition-colors',
                active === item
                  ? 'bg-accent font-medium text-accent-foreground'
                  : 'text-muted-foreground hover:bg-secondary',
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <Button type="submit" size="sm" className="h-9 gap-1" disabled={!title.trim()}>
          <Plus className="h-4 w-4" />
          添加
        </Button>
      </form>

      {reminder ? (
        <div className="flex items-center gap-1.5 pl-1 text-[11px] text-[var(--notes-blue)]">
          <Bell className="h-3 w-3" strokeWidth={1.8} />
          <span>
            {formatReminderTime(reminder.baseAt - (reminder.offsetMinutes ?? 0) * 60_000)}
            {reminder.repeat && reminder.repeat.type !== 'none'
              ? ` · ${repeatLabel(reminder.repeat)}`
              : ''}
          </span>
          <button
            type="button"
            aria-label="清除提醒"
            onClick={() => setReminder(null)}
            className="rounded p-0.5 hover:bg-[var(--notes-hover)]"
          >
            <X className="h-3 w-3" strokeWidth={2} />
          </button>
        </div>
      ) : null}

      {editingReminder ? (
        <ReminderEditor
          onSave={(input) => {
            setReminder(input);
            setEditingReminder(false);
          }}
          onCancel={() => setEditingReminder(false)}
        />
      ) : null}
    </div>
  );
}
