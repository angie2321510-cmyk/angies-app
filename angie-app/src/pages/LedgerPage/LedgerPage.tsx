import { useState } from 'react';
import { useAppData } from '@/store/app-data-context';
import {
  addLedgerEntry,
  removeLedgerEntry,
  updateLedgerEntry,
} from '@/store/mutations';
import {
  categoryBreakdown,
  ledgerByDay,
  ledgerInRange,
  ledgerSummary,
} from '@/store/selectors';
import type { LedgerRange } from '@/store/selectors';
import type { ILedgerEntry, LedgerInput } from '@/lib/types';
import { fmtMoney, fmtSignedMoney } from '@/lib/format';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import StatCard from '@/components/common/StatCard';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EntryForm from '@/pages/LedgerPage/components/EntryForm';
import LedgerRow from '@/pages/LedgerPage/components/LedgerRow';
import CategoryBars from '@/pages/LedgerPage/components/CategoryBars';
import { cn } from '@/lib/utils';

const RANGE_LABELS: Array<[LedgerRange, string]> = [
  ['thisMonth', '本月'],
  ['lastMonth', '上月'],
  ['all', '全部'],
];

export default function LedgerPage() {
  const { data, today, commit } = useAppData();
  const [range, setRange] = useState<LedgerRange>('thisMonth');
  const [pendingDelete, setPendingDelete] = useState<ILedgerEntry | null>(null);

  const summary = ledgerSummary(data.ledger, range, today);
  const rows = ledgerInRange(data.ledger, range, today);
  const days = ledgerByDay(rows);
  const slices = categoryBreakdown(data.ledger, range, today);

  return (
    <>
      <PageHeader title="记账" description="收入与支出分开记，随时知道这个月还剩多少" />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="收入" value={fmtMoney(summary.income)} />
        <StatCard label="支出" value={fmtMoney(summary.expense)} />
        <StatCard
          label="结余"
          value={fmtSignedMoney(summary.balance)}
          tone={summary.balance < 0 ? 'warning' : 'default'}
        />
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="flex gap-1 rounded-md border border-border bg-card p-0.5">
          {RANGE_LABELS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={cn(
                'rounded px-3 py-1.5 text-xs transition-colors',
                range === key
                  ? 'bg-accent font-medium text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">共 {rows.length} 笔</span>
      </div>

      <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <div className="min-w-0 space-y-4">
          <EntryForm
            today={today}
            onAdd={(input: LedgerInput) => commit((d) => addLedgerEntry(d, input))}
          />

          <SectionCard title="明细" bodyClassName="p-3">
            {rows.length === 0 ? (
              <EmptyState
                title="这个范围内还没有记录"
                description="在上面记一笔收入或支出，明细会按天归组显示。"
              />
            ) : (
              <div className="space-y-4">
                {days.map((day) => (
                  <div key={day.date}>
                    <div className="mb-1 flex items-baseline justify-between border-b border-border/70 pb-1">
                      <span className="text-[12px] font-medium tabular-nums text-foreground">
                        {day.date}
                      </span>
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {day.income > 0 ? `收 +${fmtMoney(day.income)}` : ''}
                        {day.income > 0 && day.expense > 0 ? ' · ' : ''}
                        {day.expense > 0 ? `支 -${fmtMoney(day.expense)}` : ''}
                      </span>
                    </div>
                    <div className="divide-y divide-border/60">
                      {day.entries.map((entry) => (
                        <LedgerRow
                          key={entry.id}
                          entry={entry}
                          onUpdate={(patch) =>
                            commit((d) => updateLedgerEntry(d, entry.id, patch))
                          }
                          onDelete={() => setPendingDelete(entry)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        <SectionCard title="支出构成" hint="按金额排序">
          <CategoryBars slices={slices} />
        </SectionCard>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除这笔记录？"
        description={
          pendingDelete
            ? `${pendingDelete.date} · ${pendingDelete.category} · ${fmtMoney(pendingDelete.amount)} 元将被删除。`
            : undefined
        }
        confirmLabel="删除"
        onConfirm={() => {
          if (pendingDelete) commit((d) => removeLedgerEntry(d, pendingDelete.id));
        }}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}
