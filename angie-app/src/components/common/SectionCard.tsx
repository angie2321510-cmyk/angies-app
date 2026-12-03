import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionCardProps {
  title?: string;
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

export default function SectionCard({
  title,
  hint,
  actions,
  children,
  className,
  bodyClassName,
}: SectionCardProps) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-[10px] border border-[var(--notes-sep)] bg-[var(--card)]',
        className,
      )}
    >
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--notes-sep)] px-4 py-2.5">
          <div className="flex min-w-0 items-baseline gap-2">
            <h2 className="truncate text-[13px] font-semibold text-[var(--notes-text)]">{title}</h2>
            {hint ? (
              <span className="shrink-0 text-[11px] text-[var(--notes-text-2)]">{hint}</span>
            ) : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}
