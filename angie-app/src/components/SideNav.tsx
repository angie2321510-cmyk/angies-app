import { NavLink } from 'react-router-dom';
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
import { cn } from '@/lib/utils';
import type { NavItem } from '@/components/nav-items';

const GROUPS: Array<{ title: string; items: NavItem[] }> = [
  { title: '概览', items: [{ path: '/', label: '首页', icon: LayoutDashboard }] },
  {
    title: '学习',
    items: [
      { path: '/todo', label: '待办', icon: ListChecks },
      { path: '/focus', label: '陪伴学习', icon: Timer },
      { path: '/schedule', label: '课程与计划', icon: CalendarDays },
      { path: '/notes', label: '灵感记', icon: Lightbulb },
    ],
  },
  {
    title: '生活',
    items: [
      { path: '/ledger', label: '记账', icon: Wallet },
      { path: '/diet', label: '饮食', icon: UtensilsCrossed },
      { path: '/habits', label: '习惯', icon: Flame },
      { path: '/body', label: '身体', icon: TrendingUp },
    ],
  },
  { title: '系统', items: [{ path: '/settings', label: '设置', icon: Settings }] },
];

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
  const { data, today } = useAppData();
  const counts = countsOf(data, today);

  const flat = GROUPS.flatMap((g) => g.items);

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
          <p className="px-2.5 pb-1 pt-1 text-[13px] font-semibold">所有文件夹</p>
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="notes-folder-group">{group.title}</p>
              {group.items.map((item) => (
                <FolderLink key={item.path} item={item} badge={counts[item.path]} />
              ))}
            </div>
          ))}
          <p className="mt-auto px-2.5 pt-4 text-[10px] text-[var(--notes-text-2)]">
            数据只存在这台电脑
          </p>
        </nav>
      </aside>
    </>
  );
}
