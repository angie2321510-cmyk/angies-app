import { useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { addNote, removeNote, updateNote } from '@/store/mutations';
import { NOTE_CATEGORIES } from '@/lib/types';
import { readCategories, removeCategory, renameCategory } from '@/lib/categories';
import type { INote } from '@/lib/types';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import CategoryManager from '@/components/common/CategoryManager';
import SectionCard from '@/components/common/SectionCard';
import ThreePane from '@/components/shell/ThreePane';
import NoteComposer from '@/pages/NotesPage/components/NoteComposer';
import NoteCard from '@/pages/NotesPage/components/NoteCard';
import { cn } from '@/lib/utils';

type FilterKey = string;

const SETTINGS_KEY = 'noteCategories';

export default function NotesPage() {
  const { data, today, commit } = useAppData();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('全部');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<INote | null>(null);

  const categories = readCategories(data.settings, SETTINGS_KEY, NOTE_CATEGORIES);
  const activeFilter = filter === '全部' || categories.includes(filter) ? filter : '全部';

  const keyword = query.trim();
  const visible = data.notes.filter((n) => {
    const matchCategory = activeFilter === '全部' || n.category === activeFilter;
    const matchText = keyword === '' || n.content.includes(keyword);
    return matchCategory && matchText;
  });

  const saveCategories = (next: string[]) => {
    commit((d) => ({ ...d, settings: { ...d.settings, [SETTINGS_KEY]: next } }));
    toast.success('分类已更新');
  };

  const handleRename = (from: string, to: string) => {
    commit((d) => {
      const next = renameCategory(
        readCategories(d.settings, SETTINGS_KEY, NOTE_CATEGORIES),
        from,
        to,
      ).list;
      return {
        ...d,
        notes: d.notes.map((n) => (n.category === from ? { ...n, category: to } : n)),
        settings: { ...d.settings, [SETTINGS_KEY]: next },
      };
    });
    toast.success(`「${from}」改名为「${to}」`);
  };

  const handleRemove = (name: string) => {
    const rest = categories.filter((item) => item !== name);
    // 删掉后原来的笔记归到「未分类」；连未分类都删了就用剩下的第一个
    const fallback = rest.includes('未分类') ? '未分类' : (rest[0] ?? '未分类');
    commit((d) => {
      const next = removeCategory(
        readCategories(d.settings, SETTINGS_KEY, NOTE_CATEGORIES),
        name,
      ).list;
      return {
        ...d,
        notes: d.notes.map((n) => (n.category === name ? { ...n, category: fallback } : n)),
        settings: { ...d.settings, [SETTINGS_KEY]: next },
      };
    });
    toast.success(`已删除分类「${name}」`);
  };

  const listHeader = (
    <div className="space-y-2">
      <div className="notes-search">
        <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索"
          aria-label="搜索灵感"
        />
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="按类别筛选灵感">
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
          <>
            {data.notes.length > 0 && visible.length === 0 ? (
              <p className="px-4 py-6 text-center text-[12px] text-[var(--notes-text-2)]">
                没有匹配的记录
              </p>
            ) : null}
            {visible.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                today={today}
                categories={categories}
                selected={selectedId === note.id}
                onSelect={() => setSelectedId(note.id)}
                onUpdate={(patch) => commit((d) => updateNote(d, note.id, patch))}
                onDelete={() => setPendingDelete(note)}
              />
            ))}
          </>
        }
      >
        <div className="mb-5">
          <h1 className="notes-doc-title">灵感记</h1>
          <p className="notes-doc-meta">
            共 {data.notes.length} 条 · 想到什么先记下来，不用整理
          </p>
        </div>

        <NoteComposer
          categories={categories}
          onAdd={(content, category) => commit((d) => addNote(d, content, category))}
        />

        <div className="mt-4">
          <SectionCard title="分类" hint="名字改完，原来的记录跟着走">
            <CategoryManager
              title="灵感分类"
              hint="点铅笔改名，点垃圾桶删掉；改完立刻生效。"
              categories={categories}
              fallback="未分类"
              onAdd={(name) => saveCategories([...categories, name])}
              onRename={handleRename}
              onRemove={handleRemove}
              onReset={() => {
                commit((d) => ({ ...d, settings: { ...d.settings, [SETTINGS_KEY]: [...NOTE_CATEGORIES] } }));
                toast.success('分类已恢复默认');
              }}
            />
          </SectionCard>
        </div>

        <div className="mt-6">
          {data.notes.length === 0 ? (
            <EmptyState
              title="还没有记下任何想法"
              description="在上面写一句就行，论文 idea、拍片选题都可以先丢进来。"
            />
          ) : (
            <p className="text-[12px] leading-relaxed text-[var(--notes-text-2)]">
              左边是全部灵感，点一条高亮；悬停可编辑或删除。写下的东西只保存在这台电脑。
            </p>
          )}
        </div>
      </ThreePane>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除这条灵感？"
        description={
          pendingDelete ? `「${pendingDelete.content.slice(0, 30)}」将被删除，无法恢复。` : undefined
        }
        confirmLabel="删除"
        onConfirm={() => {
          if (pendingDelete) commit((d) => removeNote(d, pendingDelete.id));
        }}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}
