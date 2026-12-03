import { useState } from 'react';
import { Check, Pencil, Trash2, X } from 'lucide-react';
import { fmtMoney } from '@/lib/format';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/types';
import type { ILedgerEntry } from '@/lib/types';
import { cn } from '@/lib/utils';

interface LedgerRowProps {
  entry: ILedgerEntry;
  onUpdate: (patch: Partial<Omit<ILedgerEntry, 'id'>>) => void;
  onDelete: () => void;
}

export default function LedgerRow({ entry, onUpdate, onDelete }: LedgerRowProps) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(String(entry.amount));
  const [category, setCategory] = useState<ILedgerEntry['category']>(entry.category);
  const [note, setNote] = useState(entry.note);
  const [date, setDate] = useState(entry.date);

  const categories =
    entry.type === '支出' ? [...EXPENSE_CATEGORIES, '其他'] : INCOME_CATEGORIES;

  if (editing) {
    const value = Number(amount);
    const valid = Number.isFinite(value) && value > 0;
    return (
      <div className="flex flex-wrap items-center gap-2 py-2" role="group" aria-label="编辑账目">
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
          aria-label="编辑金额"
          inputMode="decimal"
          className="h-7 w-20 rounded border border-border bg-background px-1.5 text-sm tabular-nums"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as ILedgerEntry['category'])}
          aria-label="编辑分类"
          className="h-7 rounded border border-border bg-background px-1 text-xs"
        >
          {[...new Set(categories)].map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-label="编辑备注"
          className="h-7 min-w-[90px] flex-1 rounded border border-border bg-background px-1.5 text-xs"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="编辑记账日期"
          className="h-7 rounded border border-border bg-background px-1 text-xs"
        />
        <button
          type="button"
          aria-label="保存账目"
          disabled={!valid}
          onClick={() => {
            if (!valid) return;
            onUpdate({
              amount: Math.round(value * 100) / 100,
              category,
              note: note.trim(),
              date,
            });
            setEditing(false);
          }}
          className="rounded p-1 text-primary disabled:opacity-40 hover:bg-secondary"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="取消编辑账目"
          onClick={() => setEditing(false)}
          className="rounded p-1 text-muted-foreground hover:bg-secondary"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="group flex items-center gap-2.5 py-2">
      <span
        className={cn(
          'shrink-0 rounded px-1.5 py-0.5 text-[10px]',
          entry.type === '收入' ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground',
        )}
      >
        {entry.category}
      </span>
      <span className="min-w-0 flex-1 truncate text-[13px] text-foreground">
        {entry.note || '—'}
      </span>
      <span
        className={cn(
          'shrink-0 text-[13px] tabular-nums',
          entry.type === '收入' ? 'font-medium text-primary' : 'text-foreground',
        )}
      >
        {entry.type === '收入' ? '+' : '-'}
        {fmtMoney(entry.amount)}
      </span>
      <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          type="button"
          aria-label={`编辑账目 ${entry.note || entry.category}`}
          onClick={() => setEditing(true)}
          className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          aria-label={`删除账目 ${entry.note || entry.category}`}
          onClick={onDelete}
          className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
