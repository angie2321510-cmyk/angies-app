import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: 'default' | 'warning';
  onClick?: () => void;
}

export default function StatCard({ label, value, hint, tone = 'default', onClick }: StatCardProps) {
  const content = (
    <>
      <p className="text-[11px] tracking-wide text-[var(--notes-text-2)]">{label}</p>
      <p
        className={cn(
          'mt-1.5 text-[24px] font-semibold leading-none tracking-tight tabular-nums',
          tone === 'warning' ? 'text-[var(--warning)]' : 'text-[var(--notes-text)]',
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-[11px] text-[var(--notes-text-2)]">{hint}</p> : null}
    </>
  );

  const base =
    'rounded-[10px] border border-[var(--notes-sep)] bg-[var(--card)] px-4 py-3.5 text-left';

  if (!onClick) {
    return (
      <div data-stat={label} className={base}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-stat={label}
      onClick={onClick}
      className={cn(base, 'transition-colors hover:bg-[var(--notes-hover)]')}
    >
      {content}
    </button>
  );
}
