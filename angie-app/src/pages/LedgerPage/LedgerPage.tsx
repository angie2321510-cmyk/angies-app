import { useState } from 'react';
import { useAppData } from '@/store/app-data-context';
import { addLedgerEntry, removeLedgerEntry, updateLedgerEntry } from '@/store/mutations';
import { categoryBreakdown, ledgerByDay, ledgerInRange, ledgerSummary } from '@/store/selectors';
import type { LedgerRange } from '@/store/selectors';
import type { ILedgerEntry, LedgerInput } from '@/lib/types';
import { fmtMoney, fmtSignedMoney } from '@/lib/format';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import StatCard from '@/components/common/StatCard';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ThreePane from '@/components/shell/ThreePane';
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

  const listHeader = (
    <div className="space-y-2">
      <div className="flex gap-0.5 rounded-[7px] bg-[var(--notes-field)] p-0.5">
        {RANGE_LABELS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setRange(key)}
            className={cn(
              'flex-1 rounded-[5px] px-2 py-1 text-[12px] transition-colors',
              range === key
                ? 'bg-[var(--card)] font-medium text-[var(--notes-text)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                : 'text-[var(--notes-text-2)] hover:text-[var(--notes-text)]',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex items-baseline justify-between px-0.5">
        <span className="text-[11px] text-[var(--notes-text-2)]">共 {rows.length} 笔</span>
        <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">
          结余 {fmtSignedMoney(summary.balance)}
        </span>
      </div>
    </div>
  );

  return (
    <>
      <ThreePane
        listHeader={listHeader}
        list={
          <div className="notes-enter">
            {rows.length === 0 ? (
              <EmptyState
                title="这个范围内还没有记录"
                description="右侧记一笔收入或支出，明细会按天归组显示。"
              />
            ) : (
              days.map((day) => (
                <div key={day.date}>
                  <div className="flex items-baseline justify-between border-b border-[var(--notes-sep)] bg-[var(--notes-sidebar)] px-3.5 py-1.5">
                    <span className="text-[11px] font-medium tabular-nums text-[var(--notes-text-2)]">
                      {day.date}
                    </span>
                    <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">
                      {day.income > 0 ? `收 +${fmtMoney(day.income)}` : ''}
                      {day.income > 0 && day.expense > 0 ? ' · ' : ''}
                      {day.expense > 0 ? `支 -${fmtMoney(day.expense)}` : ''}
                    </span>
                  </div>
                  {day.entries.map((entry) => (
                    <LedgerRow
                      key={entry.id}
                      entry={entry}
                      onUpdate={(patch) => commit((d) => updateLedgerEntry(d, entry.id, patch))}
                      onDelete={() => setPendingDelete(entry)}
                    />
                  ))}
                </div>
              ))
            )}
          </div>
        }
      >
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

        <div className="mt-5">
          <EntryForm
            today={today}
            onAdd={(input: LedgerInput) => commit((d) => addLedgerEntry(d, input))}
          />
        </div>

        <div className="mt-4">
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
      </ThreePane>
    </>
  );
}
