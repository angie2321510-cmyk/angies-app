import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import SideNav from '@/components/SideNav';
import { PRIMARY_NAV, SETTINGS_NAV } from '@/components/nav-items';

const THEME_KEY = 'angie-theme';
/** 采用「列表栏 + 编辑区」三栏结构的页面 */
const SPLIT_ROUTES = ['/notes', '/todo', '/ledger', '/diet', '/habits', '/body'];

function initialDark(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    /* 读不到就跟随系统 */
  }
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

interface AppShellProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const { pathname } = useLocation();
  const [dark, setDark] = useState(initialDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      /* 忽略写入失败 */
    }
  }, [dark]);

  const all = [...PRIMARY_NAV, SETTINGS_NAV];
  const current =
    all.find((item) => (item.path === '/' ? pathname === '/' : pathname.startsWith(item.path))) ??
    all[0];

  const today = new Date();
  const dateLabel = `${today.getMonth() + 1}月${today.getDate()}日`;

  return (
    <div className="notes-shell">
      {/* 工具栏 ＝ 备忘录窗口顶部条 */}
      <div className="notes-toolbar">
        <span className="notes-light bg-[#ff5f57]" />
        <span className="notes-light bg-[#febc2e]" />
        <span className="notes-light bg-[#28c840]" />
        <div className="ml-2 flex min-w-0 items-baseline gap-2">
          <span className="truncate text-[13px] font-semibold text-[var(--notes-text)]">
            {current.label}
          </span>
          <span className="hidden text-[11px] text-[var(--notes-text-2)] sm:inline">
            工作与生活
          </span>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden text-[11px] tabular-nums text-[var(--notes-text-2)] sm:inline">
            {dateLabel}
          </span>
          <button
            type="button"
            onClick={() => setDark((v) => !v)}
            aria-label={dark ? '切换到浅色模式' : '切换到深色模式'}
            className="grid h-7 w-7 place-items-center rounded-md text-[var(--notes-text-2)] transition-colors hover:bg-[var(--notes-hover)] hover:text-[var(--notes-text)]"
          >
            {dark ? <Sun className="h-4 w-4" strokeWidth={1.6} /> : <Moon className="h-4 w-4" strokeWidth={1.6} />}
          </button>
        </div>
      </div>

      <div className="notes-body">
        <SideNav />
        <div
          className="min-h-0 overflow-y-auto"
          data-scroll-split={SPLIT_ROUTES.includes(pathname) ? 'true' : 'false'}
        >
          <main
            data-split={SPLIT_ROUTES.includes(pathname) ? 'true' : 'false'}
            className="notes-enter mx-auto w-full max-w-[1120px] px-4 py-5 sm:px-6 lg:px-8 lg:py-7"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
