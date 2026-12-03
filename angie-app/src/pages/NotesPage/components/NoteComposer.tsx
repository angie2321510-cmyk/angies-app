import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { NoteCategory } from '@/lib/types';
import { cn } from '@/lib/utils';

interface NoteComposerProps {
  /** 当前可选的分类清单（用户自己维护） */
  categories: string[];
  onAdd: (content: string, category: NoteCategory) => void;
}

export default function NoteComposer({ categories, onAdd }: NoteComposerProps) {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>(categories[0] ?? '未分类');

  // 分类被删掉时，选择回落到第一个可用的
  const active = categories.includes(category) ? category : (categories[0] ?? '未分类');
  const options = categories.includes(active) ? categories : [active, ...categories];

  const submit = () => {
    const text = content.trim();
    if (!text) return;
    onAdd(text, active);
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
          {options.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={cn(
                'rounded-full px-2.5 py-1 text-[11px] transition-colors',
                active === item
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
