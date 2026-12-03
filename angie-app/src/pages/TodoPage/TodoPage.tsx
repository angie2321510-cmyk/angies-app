import { useState } from 'react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { addTodo, removeTodo, toggleTodo, updateTodo } from '@/store/mutations';
import { countTodayTodo, groupTodos } from '@/store/selectors';
import type { ITodo, TodoCategory, TodoInput } from '@/lib/types';
import { TODO_CATEGORIES } from '@/lib/types';
import { readCategories, removeCategory, renameCategory } from '@/lib/categories';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import CategoryManager from '@/components/common/CategoryManager';
import ThreePane from '@/components/shell/ThreePane';
import TodoForm from '@/pages/TodoPage/components/TodoForm';
import TodoRow from '@/pages/TodoPage/components/TodoRow';
import { cn } from '@/lib/utils';

type TabKey = 'open' | 'done';
type FilterKey = TodoCategory | '全部';

const SETTINGS_KEY = 'todoCategories';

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
  categories: string[];
  onToggle: (id: string) => void;
  onUpdate: (id: string, patch: Partial<Pick<ITodo, 'title' | 'dueDate' | 'category'>>) => void;
  onDelete: (todo: ITodo) => void;
}

function GroupBlock({
  label,
  items,
  tone,
  today,
  categories,
  onToggle,
  onUpdate,
  onDelete,
}: GroupBlockProps) {
  if (items.length === 0) return null;
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-[var(--notes-sep)] bg-[var(--notes-sidebar)] px-3.5 py-1.5">
        <h3
          className={cn(
            'text-[11px] font-semibold tracking-wide',
            tone === 'warning' ? 'text-[var(--warning)]' : 'text-[var(--notes-text-2)]',
          )}
        >
          {label}
        </h3>
        <span className="text-[11px] text-[var(--notes-text-2)]">{items.length}</span>
      </div>
      {items.map((todo) => (
        <TodoRow
          key={todo.id}
          todo={todo}
          today={today}
          categories={categories}
          onToggle={() => onToggle(todo.id)}
          onUpdate={(patch) => onUpdate(todo.id, patch)}
          onDelete={() => onDelete(todo)}
        />
      ))}
    </div>
  );
}

export default function TodoPage() {
  const { data, today, commit } = useAppData();
  const [tab, setTab] = useState<TabKey>('open');
  const [filter, setFilter] = useState<FilterKey>('全部');
  const [pendingDelete, setPendingDelete] = useState<ITodo | null>(null);

  const categories = readCategories(data.settings, SETTINGS_KEY, TODO_CATEGORIES);
  const activeFilter = filter === '全部' || categories.includes(filter) ? filter : '全部';

  const byCategory = data.todos.filter(
    (t) => activeFilter === '全部' || t.category === activeFilter,
  );
  const openGroups = groupTodos(byCategory, today);
  const doneItems = byCategory
    .filter((t) => t.done)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const openCount = data.todos.filter((t) => !t.done).length;
  const doneCount = data.todos.length - openCount;
  const todayStat = countTodayTodo(data.todos, today);

  const openTotal =
    openGroups.overdue.length +
    openGroups.today.length +
    openGroups.week.length +
    openGroups.later.length;

  const saveCategories = (next: string[]) => {
    commit((d) => ({ ...d, settings: { ...d.settings, [SETTINGS_KEY]: next } }));
    toast.success('分类已更新');
  };

  const handleRename = (from: string, to: string) => {
    commit((d) => {
      const next = renameCategory(
        readCategories(d.settings, SETTINGS_KEY, TODO_CATEGORIES),
        from,
        to,
      ).list;
      return {
        ...d,
        todos: d.todos.map((t) => (t.category === from ? { ...t, category: to } : t)),
        settings: { ...d.settings, [SETTINGS_KEY]: next },
      };
    });
    toast.success(`「${from}」改名为「${to}」`);
  };

  const handleRemove = (name: string) => {
    const rest = categories.filter((item) => item !== name);
    const fallback = rest.includes('其他') ? '其他' : (rest[0] ?? '其他');
    commit((d) => {
      const next = removeCategory(
        readCategories(d.settings, SETTINGS_KEY, TODO_CATEGORIES),
        name,
      ).list;
      return {
        ...d,
        todos: d.todos.map((t) => (t.category === name ? { ...t, category: fallback } : t)),
        settings: { ...d.settings, [SETTINGS_KEY]: next },
      };
    });
    toast.success(`已删除分类「${name}」`);
  };

  const listHeader = (
    <div className="space-y-2">
      <div className="flex gap-0.5 rounded-[7px] bg-[var(--notes-field)] p-0.5">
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
              'flex-1 rounded-[5px] px-2 py-1 text-[12px] transition-colors',
              tab === key
                ? 'bg-[var(--card)] font-medium text-[var(--notes-text)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[var(--notes-text-2)] hover:text-[var(--notes-text)]',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="按类别筛选">
        {(['全部', ...categories] as FilterKey[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={cn(
              'rounded-full px-2.5 py-[3px] text-[11px] transition-colors',
              activeFilter === item
                ? 'bg-[var(--notes-blue-bg)] font-medium text-[var(--notes-blue)]'
                : 'text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)]',
            )}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <ThreePane
        listHeader={listHeader}
        list={
          <div className="notes-enter">
            {data.todos.length === 0 ? (
              <EmptyState
                title="还没有任何待办"
                description="右侧输入一件事、选好截止日期和类别，回车就加进来了。"
              />
            ) : tab === 'open' ? (
              openTotal === 0 ? (
                <EmptyState
                  title={activeFilter === '全部' ? '未完成的都做完了' : `没有「${activeFilter}」类的待办`}
                  description={
                    activeFilter === '全部' ? '去「已完成」看看做过的，或者加一件新的。' : '换个类别筛选看看。'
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
                    categories={categories}
                    onToggle={(id) => commit((d) => toggleTodo(d, id))}
                    onUpdate={(id, patch) => commit((d) => updateTodo(d, id, patch))}
                    onDelete={setPendingDelete}
                  />
                ))
              )
            ) : doneItems.length === 0 ? (
              <EmptyState title="还没有完成的任务" description="勾掉一件，它就会出现在这里。" />
            ) : (
              doneItems.map((todo) => (
                <TodoRow
                  key={todo.id}
                  todo={todo}
                  today={today}
                  categories={categories}
                  onToggle={() => commit((d) => toggleTodo(d, todo.id))}
                  onUpdate={(patch) => commit((d) => updateTodo(d, todo.id, patch))}
                  onDelete={() => setPendingDelete(todo)}
                />
              ))
            )}
          </div>
        }
      >
        <PageHeader
          title="待办"
          description={`今天到期 ${todayStat.total} 件，已完成 ${todayStat.done} 件`}
        />

        <TodoForm
          today={today}
          categories={categories}
          onAdd={(input: TodoInput) => commit((d) => addTodo(d, input))}
        />

        <div className="mt-4">
          <SectionCard title="分类" hint="名字改完，原来的待办跟着走">
            <CategoryManager
              title="待办分类"
              hint="点铅笔改名，点垃圾桶删掉；改完立刻生效。"
              categories={categories}
              fallback="其他"
              onAdd={(name) => saveCategories([...categories, name])}
              onRename={handleRename}
              onRemove={handleRemove}
              onReset={() => {
                commit((d) => ({ ...d, settings: { ...d.settings, [SETTINGS_KEY]: [...TODO_CATEGORIES] } }));
                toast.success('分类已恢复默认');
              }}
            />
          </SectionCard>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <SectionCard bodyClassName="px-4 py-3">
            <p className="text-[11px] text-[var(--notes-text-2)]">未完成</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">{openCount}</p>
          </SectionCard>
          <SectionCard bodyClassName="px-4 py-3">
            <p className="text-[11px] text-[var(--notes-text-2)]">今天到期</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">{todayStat.total}</p>
          </SectionCard>
          <SectionCard bodyClassName="px-4 py-3">
            <p className="text-[11px] text-[var(--notes-text-2)]">已完成</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">{doneCount}</p>
          </SectionCard>
        </div>

        <p className="mt-4 text-[12px] leading-relaxed text-[var(--notes-text-2)]">
          左边按逾期 / 今天 / 本周 / 以后自动分组，勾一下直接标完成；标题、日期、类别都能就地改。
        </p>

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
      </ThreePane>
    </>
  );
}
