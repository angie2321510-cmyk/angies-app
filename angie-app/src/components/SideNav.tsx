import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FolderCog } from 'lucide-react';
import { toast } from 'sonner';
import {
  CalendarDays,
  Flame,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  Settings,
  Timer,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { useAppData } from '@/store/app-data-context';
import { sumMeals } from '@/store/selectors';
import {
  DEFAULT_SIDEBAR_GROUPS,
  readSidebarGroups,
  type SidebarGroup,
} from '@/lib/sidebar';
import { cn } from '@/lib/utils';
import type { NavItem } from '@/components/nav-items';
import SidebarManager from '@/components/shell/SidebarManager';

/** 页面图标与文案是固定的，文件夹结构（哪几组、叫什么）可以在存档里改 */
const NAV_LOOKUP: Record<string, NavItem> = Object.fromEntries(
  [
    { path: '/', label: '首页', icon: LayoutDashboard },
    { path: '/todo', label: '待办', icon: ListChecks },
    { path: '/focus', label: '陪伴学习', icon: Timer },
    { path: '/schedule', label: '课程与计划', icon: CalendarDays },
    { path: '/notes', label: '灵感记', icon: Lightbulb },
    { path: '/ledger', label: '记账', icon: Wallet },
    { path: '/diet', label: '饮食', icon: UtensilsCrossed },
    { path: '/habits', label: '习惯', icon: Flame },
    { path: '/body', label: '身体', icon: TrendingUp },
    { path: '/settings', label: '设置', icon: Settings },
  ].map((item) => [item.path, item as NavItem]),
);

function countsOf(data: ReturnType<typeof useAppData>['data'], today: string): Record<string, string> {
  const pending = data.todos.filter((t) => !t.done).length;
  const kcal = sumMeals(data.meals, today);
  const checked = data.habits.filter((h) => h.checkins.includes(today)).length;
  const pomodoros = data.pomodoroRecords.filter((r) => r.completedAt.slice(0, 10) === today).length;
  return {
    '/todo': pending ? String(pending) : '',
    '/focus': pomodoros ? String(pomodoros) : '',
    '/notes': data.notes.length ? String(data.notes.length) : '',
    '/ledger': data.ledger.length ? String(data.ledger.length) : '',
    '/diet': kcal ? `${kcal}` : '',
    '/habits': data.habits.length ? `${checked}/${data.habits.length}` : '',
  };
}

function FolderLink({
  item,
  badge,
  compact,
}: {
  item: NavItem;
  badge?: string;
  compact?: boolean;
}) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      className={cn('notes-folder', compact && 'shrink-0 whitespace-nowrap')}
    >
      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
      <span className="flex-1 truncate">{item.label}</span>
      {badge && !compact ? (
        <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">{badge}</span>
      ) : null}
    </NavLink>
  );
}

export default function SideNav() {
  const { data, today, commit } = useAppData();
  const counts = countsOf(data, today);
  const [managing, setManaging] = useState(false);

  const groups = readSidebarGroups(data.settings);
  const flat = groups.flatMap((group) =>
    group.paths.map((path) => NAV_LOOKUP[path]).filter((item): item is NavItem => Boolean(item)),
  );

  const saveGroups = (next: SidebarGroup[]) => {
    commit((d) => ({ ...d, settings: { ...d.settings, sidebarGroups: next } }));
  };

  return (
    <>
      {/* 窄屏：横向文件夹条 */}
      <nav
        aria-label="顶部导航"
        className="sticky top-[52px] z-30 flex gap-1 overflow-x-auto border-b px-2 py-1.5 md:hidden"
        style={{ background: 'var(--notes-sidebar)', borderColor: 'var(--notes-sep)' }}
      >
        {flat.map((item) => (
          <FolderLink key={item.path} item={item} compact />
        ))}
      </nav>

      {/* 宽屏：文件夹边栏 */}
      <aside className="notes-sidebar hidden md:flex" aria-label="侧栏导航">
        <nav aria-label="文件夹" className="flex flex-col gap-0.5">
          <div className="flex items-center justify-between gap-1 pr-1">
            <p className="px-2.5 pb-1 pt-1 text-[13px] font-semibold">所有文件夹</p>
            <button
              type="button"
              aria-label="整理文件夹"
              onClick={() => setManaging(true)}
              className="mb-0.5 rounded p-1 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)] hover:text-[var(--notes-text)]"
            >
              <FolderCog className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
          {groups.map((group) => (
            <div key={group.id}>
              <p className="notes-folder-group">{group.title}</p>
              {group.paths.map((path) =>
                NAV_LOOKUP[path] ? (
                  <FolderLink key={path} item={NAV_LOOKUP[path]} badge={counts[path]} />
                ) : null,
              )}
            </div>
          ))}
          <p className="mt-auto px-2.5 pt-4 text-[10px] text-[var(--notes-text-2)]">
            数据只存在这台电脑
          </p>
        </nav>
      </aside>

      <SidebarManager
        open={managing}
        groups={groups}
        onChange={(next) => {
          saveGroups(next);
        }}
        onClose={() => setManaging(false)}
        onReset={() => {
          saveGroups(DEFAULT_SIDEBAR_GROUPS.map((group) => ({ ...group, paths: [...group.paths] })));
          toast.success('文件夹已恢复默认');
        }}
      />
    </>
  );
}
