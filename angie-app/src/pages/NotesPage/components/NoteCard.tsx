import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { relativeTime } from '@/lib/date';
import type { INote, NoteCategory } from '@/lib/types';
import { cn } from '@/lib/utils';

interface NoteCardProps {
  note: INote;
  today: string;
  /** 当前可选的分类清单（用户自己维护） */
  categories: string[];
  selected?: boolean;
  onSelect?: () => void;
  onUpdate: (patch: Partial<Pick<INote, 'content' | 'category'>>) => void;
  onDelete: () => void;
}

export default function NoteCard({
  note,
  today,
  categories,
  selected,
  onSelect,
  onUpdate,
  onDelete,
}: NoteCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const [category, setCategory] = useState<NoteCategory>(note.category);

  // 自己这条的分类即使不在清单里也要能显示出来
  const options = categories.includes(note.category)
    ? categories
    : [note.category, ...categories];
  const active = categories.includes(category) ? category : note.category;

  const [firstLine, ...rest] = note.content.split('\n');
  const preview = rest.join(' ').trim();

  const save = () => {
    const text = draft.trim();
    if (!text) return;
    onUpdate({ content: text, category: active });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="notes-list-row" role="group" aria-label="编辑灵感中">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="编辑灵感内容"
          rows={4}
          className="w-full resize-none rounded-[8px] border border-[var(--notes-sep)] bg-[var(--notes-editor)] p-2 text-[13px] leading-[1.5] outline-none focus-visible:ring-2 focus-visible:ring-[var(--notes-blue)]/30"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1" role="group" aria-label="编辑类别">
            {options.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] transition-colors',
                  active === item
                    ? 'bg-[var(--notes-blue-bg)] font-medium text-[var(--notes-blue)]'
                    : 'text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)]',
                )}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <Button variant="ghost" size="sm" className="h-7 text-[12px]" onClick={() => setEditing(false)}>
              取消
            </Button>
            <Button size="sm" className="h-7 text-[12px]" onClick={save} disabled={!draft.trim()}>
              保存
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <article
      className="notes-list-row group"
      data-selected={selected ? 'true' : 'false'}
      onClick={onSelect}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p className="notes-row-title min-w-0 truncate">{firstLine}</p>
        <span className="notes-row-meta shrink-0">
          {relativeTime(note.createdAt, today)}
        </span>
      </div>
      {preview ? <p className="notes-row-preview">{preview}</p> : null}
      <div className="mt-1.5 flex items-center justify-between">
        <span className="text-[11px] text-[var(--notes-text-2)]">{note.category}</span>
        <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setEditing(true);
            }}
            aria-label={`编辑灵感 ${note.content.slice(0, 8)}`}
            className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[var(--notes-text)]"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            aria-label={`删除灵感 ${note.content.slice(0, 8)}`}
            className="rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[var(--destructive)]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </article>
  );
}
