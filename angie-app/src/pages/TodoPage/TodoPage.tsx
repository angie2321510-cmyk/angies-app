import { useState } from 'react';
import { useAppData } from '@/store/app-data-context';
import {
  addTodo,
  removeTodo,
  toggleTodo,
  updateTodo,
} from '@/store/mutations';
import { countTodayTodo, groupTodos } from '@/store/selectors';
import type { ITodo, TodoCategory, TodoInput } from '@/lib/types';
import { TODO_CATEGORIES } from '@/lib/types';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import TodoForm from '@/pages/TodoPage/components/TodoForm';
import TodoRow from '@/pages/TodoPage/components/TodoRow';
import { cn } from '@/lib/utils';

type TabKey = 'open' | 'done';
type FilterKey = TodoCategory | '全部';

const GROUP_META: Array<{ key: 'overdue' | 'today' | 'week' | 'later'; label: string }> = [
  { key: 'overdue', label: '逾期' },
  { key: 'today', label: '今天' },
  { key: 'week', label: '本周' },
  { key: 'later', label: '以后' },
];

interface GroupBlockProps {
  label: string;
  items: ITodo[];
  tone?: 'warning';
  today: string;
  onToggle: (id: string) => void;
  onUpdate: (id: string, patch: Partial<Pick<ITodo, 'title' | 'dueDate' | 'category'>>) => void;
  onDelete: (todo: ITodo) => void;
}

function GroupBlock({ label, items, tone, today, onToggle, onUpdate, onDelete }: GroupBlockProps) {
  if (items.length === 0) return null;
  return (
    <div className="mb-4 last:mb-0">
      <div className="mb-1 flex items-center gap-2 px-1">
        <h3
          className={cn(
            'text-[12px] font-semibold tracking-wide',
            tone === 'warning' ? 'text-warning' : 'text-muted-foreground',
          )}
        >
          {label}
        </h3>
        <span className="text-[11px] text-muted-foreground">{items.length}</span>
      </div>
      <div className="divide-y divide-border/70">
        {items.map((todo) => (
          <TodoRow
            key={todo.id}
            todo={todo}
            today={today}
            onToggle={() => onToggle(todo.id)}
            onUpdate={(patch) => onUpdate(todo.id, patch)}
            onDelete={() => onDelete(todo)}
          />
        ))}
      </div>
    </div>
  );
}

export default function TodoPage() {
  const { data, today, commit } = useAppData();
  const [tab, setTab] = useState<TabKey>('open');
  const [filter, setFilter] = useState<FilterKey>('全部');
  const [pendingDelete, setPendingDelete] = useState<ITodo | null>(null);

  const byCategory = data.todos.filter((t) => filter === '全部' || t.category === filter);
  const openGroups = groupTodos(byCategory, today);
  const doneItems = byCategory
    .filter((t) => t.done)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const openCount = data.todos.filter((t) => !t.done).length;
  const doneCount = data.todos.length - openCount;
  const todayStat = countTodayTodo(data.todos, today);

  const handleAdd = (input: TodoInput) => {
    commit((d) => addTodo(d, input));
  };

  return (
    <>
      <PageHeader
        title="待办"
        description={`今天到期 ${todayStat.total} 件，已完成 ${todayStat.done} 件`}
      />

      <TodoForm today={today} onAdd={handleAdd} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-md border border-border bg-card p-0.5">
          {(
            [
              ['open', `未完成 ${openCount}`],
              ['done', `已完成 ${doneCount}`],
            ] as Array<[TabKey, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                'rounded px-3 py-1.5 text-xs transition-colors',
                tab === key
                  ? 'bg-accent font-medium text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="按类别筛选">
          {(['全部', ...TODO_CATEGORIES] as FilterKey[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={cn(
                'rounded-full px-2.5 py-1 text-[11px] transition-colors',
                filter === item
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border text-muted-foreground hover:bg-secondary',
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <SectionCard className="mt-3" bodyClassName="p-3">
        {data.todos.length === 0 ? (
          <EmptyState
            title="还没有任何待办"
            description="在上面输入一件事、选好截止日期和类别，回车就加进来了。"
          />
        ) : tab === 'open' ? (
          openGroups.overdue.length +
            openGroups.today.length +
            openGroups.week.length +
            openGroups.later.length ===
          0 ? (
            <EmptyState
              title={filter === '全部' ? '未完成的都做完了' : `没有「${filter}」类的待办`}
              description={
                filter === '全部' ? '去「已完成」看看做过的，或者加一件新的。' : '换个类别筛选看看。'
              }
            />
          ) : (
            GROUP_META.map((group) => (
              <GroupBlock
                key={group.key}
                label={group.label}
                tone={group.key === 'overdue' ? 'warning' : undefined}
                items={openGroups[group.key]}
                today={today}
                onToggle={(id) => commit((d) => toggleTodo(d, id))}
                onUpdate={(id, patch) => commit((d) => updateTodo(d, id, patch))}
                onDelete={setPendingDelete}
              />
            ))
          )
        ) : doneItems.length === 0 ? (
          <EmptyState title="还没有完成的任务" description="勾掉一件，它就会出现在这里。" />
        ) : (
          <div className="divide-y divide-border/70">
            {doneItems.map((todo) => (
              <TodoRow
                key={todo.id}
                todo={todo}
                today={today}
                onToggle={() => commit((d) => toggleTodo(d, todo.id))}
                onUpdate={(patch) => commit((d) => updateTodo(d, todo.id, patch))}
                onDelete={() => setPendingDelete(todo)}
              />
            ))}
          </div>
        )}
      </SectionCard>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除这条待办？"
        description={pendingDelete ? `「${pendingDelete.title}」将被删除，无法恢复。` : undefined}
        confirmLabel="删除"
        onConfirm={() => {
          if (pendingDelete) commit((d) => removeTodo(d, pendingDelete.id));
        }}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}
