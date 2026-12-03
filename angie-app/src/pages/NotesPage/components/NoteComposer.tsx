import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { NOTE_CATEGORIES } from '@/lib/types';
import type { NoteCategory } from '@/lib/types';
import { cn } from '@/lib/utils';

interface NoteComposerProps {
  onAdd: (content: string, category: NoteCategory) => void;
}

export default function NoteComposer({ onAdd }: NoteComposerProps) {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>('论文 idea');

  const submit = () => {
    const text = content.trim();
    if (!text) return;
    onAdd(text, category);
    setContent('');
  };

  return (
    <form
      aria-label="新建灵感"
      className="rounded-lg border border-border bg-card p-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="记下想到的东西，比如一个论文切入点、一个选题方向"
        aria-label="灵感内容"
        rows={3}
        className="resize-none border-border bg-background text-sm"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1" role="group" aria-label="灵感类别">
          {NOTE_CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'rounded-full px-2.5 py-1 text-[11px] transition-colors',
                category === item
                  ? 'bg-accent font-medium text-accent-foreground'
                  : 'border border-border text-muted-foreground hover:bg-secondary',
              )}
            >
              {item}
            </button>
          ))}
        </div>
        <Button type="submit" size="sm" disabled={!content.trim()} className="h-8">
          保存
        </Button>
      </div>
    </form>
  );
}
