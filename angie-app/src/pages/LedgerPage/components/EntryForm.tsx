import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '@/lib/types';
import type { ExpenseCategory, IncomeCategory, LedgerInput, LedgerType } from '@/lib/types';
import { cn } from '@/lib/utils';

interface EntryFormProps {
  today: string;
  onAdd: (input: LedgerInput) => void;
}

export default function EntryForm({ today, onAdd }: EntryFormProps) {
  const [type, setType] = useState<LedgerType>('支出');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory | IncomeCategory>('吃饭');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today);

  const categories = type === '支出' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const value = Number(amount);
  const valid = Number.isFinite(value) && value > 0;

  const switchType = (next: LedgerType) => {
    setType(next);
    setCategory(next === '支出' ? '吃饭' : '兼职');
  };

  const submit = () => {
    if (!valid) return;
    onAdd({
      type,
      amount: Math.round(value * 100) / 100,
      category,
      note: note.trim(),
      date,
    });
    setAmount('');
    setNote('');
  };

  return (
    <form
      aria-label="记一笔"
      className="rounded-lg border border-border bg-card p-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex overflow-hidden rounded-md border border-border" role="group" aria-label="收支类型">
          {(['支出', '收入'] as LedgerType[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => switchType(item)}
              className={cn(
                'px-3 py-1.5 text-xs transition-colors',
                type === item
                  ? 'bg-accent font-medium text-accent-foreground'
                  : 'text-muted-foreground hover:bg-secondary',
              )}
            >
              {item}
            </button>
          ))}
        </div>

        <Input
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
          placeholder="金额"
          aria-label="金额"
          inputMode="decimal"
          className="h-9 w-28 border-border bg-background text-sm tabular-nums"
        />

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="记账日期"
          className="h-9 rounded-md border border-border bg-background px-2 text-sm"
        />

        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="备注（可不填）"
          aria-label="备注"
          className="h-9 min-w-[140px] flex-1 border-border bg-background text-sm"
        />

        <Button type="submit" size="sm" className="h-9" disabled={!valid}>
          记一笔
        </Button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1" role="group" aria-label="记账分类">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            className={cn(
              'rounded-full px-2.5 py-1 text-[11px] transition-colors',
              category === item
                ? 'bg-primary text-primary-foreground'
                : 'border border-border text-muted-foreground hover:bg-secondary',
            )}
          >
            {item}
          </button>
        ))}
      </div>
    </form>
  );
}
