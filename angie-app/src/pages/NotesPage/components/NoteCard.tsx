import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { relativeTime } from '@/lib/date';
import { NOTE_CATEGORIES } from '@/lib/types';
import type { INote, NoteCategory } from '@/lib/types';
import { cn } from '@/lib/utils';

interface NoteCardProps {
  note: INote;
  today: string;
  onUpdate: (patch: Partial<Pick<INote, 'content' | 'category'>>) => void;
  onDelete: () => void;
}

export default function NoteCard({ note, today, onUpdate, onDelete }: NoteCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const [category, setCategory] = useState<NoteCategory>(note.category);

  const save = () => {
    const text = draft.trim();
    if (!text) return;
    onUpdate({ content: text, category });
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="rounded-lg border border-primary/40 bg-card p-3" role="group" aria-label="编辑灵感中">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="编辑灵感内容"
          rows={4}
          className="w-full resize-none rounded border border-border bg-background p-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1" role="group" aria-label="编辑类别">
            {NOTE_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px]',
                  category === item
                    ? 'bg-accent font-medium text-accent-foreground'
                    : 'border border-border text-muted-foreground',
                )}
              >
                {item}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5">
            <Button variant="ghost" size="sm" className="h-7" onClick={() => setEditing(false)}>
              取消
            </Button>
            <Button size="sm" className="h-7" onClick={save} disabled={!draft.trim()}>
              保存
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="group flex flex-col rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/30">
      <div className="flex items-start justify-between gap-2">
        <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
          {note.category}
        </span>
        <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label={`编辑灵感 ${note.content.slice(0, 8)}`}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`删除灵感 ${note.content.slice(0, 8)}`}
            className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-6 text-foreground">
        {note.content}
      </p>
      <p className="mt-2 text-[10px] text-muted-foreground">{relativeTime(note.createdAt, today)}</p>
    </article>
  );
}
