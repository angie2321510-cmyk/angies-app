import { useState } from 'react';
import { Search } from 'lucide-react';
import { useAppData } from '@/store/app-data-context';
import { addNote, removeNote, updateNote } from '@/store/mutations';
import { NOTE_CATEGORIES } from '@/lib/types';
import type { INote, NoteCategory } from '@/lib/types';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import NoteComposer from '@/pages/NotesPage/components/NoteComposer';
import NoteCard from '@/pages/NotesPage/components/NoteCard';
import { cn } from '@/lib/utils';

type FilterKey = NoteCategory | '全部';

export default function NotesPage() {
  const { data, today, commit } = useAppData();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('全部');
  const [pendingDelete, setPendingDelete] = useState<INote | null>(null);

  const keyword = query.trim();
  const visible = data.notes.filter((n) => {
    const matchCategory = filter === '全部' || n.category === filter;
    const matchText = keyword === '' || n.content.includes(keyword);
    return matchCategory && matchText;
  });

  return (
    <>
      <PageHeader title="灵感记" description="随手记下论文 idea 和自媒体选题，事后再翻" />

      <NoteComposer
        onAdd={(content, category) => commit((d) => addNote(d, content, category))}
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索内容"
            aria-label="搜索灵感"
            className="h-8 w-full rounded-md border border-border bg-card pl-8 pr-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="按类别筛选灵感">
          {(['全部', ...NOTE_CATEGORIES] as FilterKey[]).map((item) => (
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

      <div className="mt-3">
        {data.notes.length === 0 ? (
          <EmptyState
            title="还没有记下任何想法"
            description="想到什么先记下来，不用整理，回头再来归类。"
          />
        ) : visible.length === 0 ? (
          <EmptyState
            title="没有匹配的记录"
            description={keyword ? `没有包含「${keyword}」的内容，换个词试试。` : '换个类别看看。'}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {visible.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                today={today}
                onUpdate={(patch) => commit((d) => updateNote(d, note.id, patch))}
                onDelete={() => setPendingDelete(note)}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除这条灵感？"
        description={pendingDelete ? `「${pendingDelete.content.slice(0, 30)}」将被删除，无法恢复。` : undefined}
        confirmLabel="删除"
        onConfirm={() => {
          if (pendingDelete) commit((d) => removeNote(d, pendingDelete.id));
        }}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}
