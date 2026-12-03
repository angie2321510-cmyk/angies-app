import { useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import type { IMeal } from '@/lib/types';
import { cn } from '@/lib/utils';

interface MealRowProps {
  meal: IMeal;
  onDelete: () => void;
  onUpdateGrams: (grams: number, kcal: number) => void;
}

export default function MealRow({ meal, onDelete, onUpdateGrams }: MealRowProps) {
  const [editing, setEditing] = useState(false);
  const [grams, setGrams] = useState(meal.grams !== null ? String(meal.grams) : '');

  const canEdit = meal.source === 'db' && meal.grams !== null && meal.grams > 0;

  if (editing) {
    const next = Number(grams);
    const valid = Number.isFinite(next) && next > 0;
    return (
      <div className="flex items-center gap-2 py-1.5" role="group" aria-label="修改份量">
        <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">{meal.name}</span>
        <input
          value={grams}
          onChange={(e) => setGrams(e.target.value.replace(/[^\d.]/g, ''))}
          aria-label="新克数"
          inputMode="decimal"
          className="h-7 w-16 rounded border border-border bg-background px-1.5 text-xs tabular-nums"
        />
        <span className="text-[11px] text-muted-foreground">克</span>
        <button
          type="button"
          aria-label="保存份量"
          disabled={!valid}
          onClick={() => {
            if (!valid || meal.grams === null) return;
            const ratio = meal.kcal / meal.grams;
            onUpdateGrams(next, Math.round(ratio * next));
            setEditing(false);
          }}
          className="rounded p-1 text-primary disabled:opacity-40 hover:bg-secondary"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="取消修改份量"
          onClick={() => setEditing(false)}
          className="rounded p-1 text-muted-foreground hover:bg-secondary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="notes-list-row group flex items-center gap-2">
      <span className="notes-row-title min-w-0 flex-1 truncate">{meal.name}</span>
      {meal.grams !== null ? (
        <button
          type="button"
          onClick={() => canEdit && setEditing(true)}
          aria-label={`修改 ${meal.name} 份量`}
          className={cn(
            'shrink-0 text-[11px] tabular-nums text-[var(--notes-text-2)]',
            canEdit && 'hover:text-[var(--notes-blue)] hover:underline',
          )}
        >
          {meal.grams} 克
        </button>
      ) : null}
      <span className="w-16 shrink-0 text-right text-[12px] tabular-nums text-[var(--notes-text-2)]">
        {meal.kcal} 千卡
      </span>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`删除 ${meal.name}`}
        className="rounded p-1 text-[var(--notes-text-2)] opacity-0 transition-opacity hover:text-[var(--destructive)] group-hover:opacity-100 focus:opacity-100"
      >
        <Trash2 className="h-3 w-3" strokeWidth={1.5} />
      </button>
    </div>
  );
}
