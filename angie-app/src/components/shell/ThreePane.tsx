import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface ThreePaneProps {
  list: ReactNode;
  listHeader?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * 备忘录三栏：文件夹边栏（外壳） + 列表栏 + 编辑区
 * 宽屏按 1 : 1.2 : 2.5 的比例分配，窄屏自动堆叠成单栏。
 */
export default function ThreePane({ list, listHeader, children, className }: ThreePaneProps) {
  return (
    <div
      className={cn(
        'grid min-h-[calc(100vh-52px)] grid-cols-1 lg:grid-cols-[minmax(280px,1.2fr)_minmax(0,2.5fr)]',
        className,
      )}
    >
      <div className="notes-list-pane border-b border-[var(--notes-sep)] lg:border-b-0">
        {listHeader ? (
          <div className="border-b border-[var(--notes-sep)] px-3 py-2.5">{listHeader}</div>
        ) : null}
        <div className="notes-list-scroll">{list}</div>
      </div>
      <div className="notes-editor-pane">{children}</div>
    </div>
  );
}
