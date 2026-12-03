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
      <p className="text-[11px] tracking-wide text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-1.5 text-[22px] font-semibold leading-none tabular-nums',
          tone === 'warning' ? 'text-warning' : 'text-foreground',
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p> : null}
    </>
  );

  if (!onClick) {
    return (
      <div data-stat={label} className="rounded-lg border border-border bg-card px-4 py-3.5">
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-stat={label}
      onClick={onClick}
      className="rounded-lg border border-border bg-card px-4 py-3.5 text-left transition-colors hover:border-primary/40 hover:bg-secondary/60"
    >
      {content}
    </button>
  );
}
