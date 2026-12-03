import { NavLink, useLocation } from 'react-router-dom';
import { PRIMARY_NAV, SETTINGS_NAV } from '@/components/nav-items';
import type { NavItem } from '@/components/nav-items';
import { cn } from '@/lib/utils';

function isActive(path: string, pathname: string): boolean {
  return path === '/' ? pathname === '/' : pathname.startsWith(path);
}

function NavEntry({ item, pathname, compact }: { item: NavItem; pathname: string; compact?: boolean }) {
  const active = isActive(item.path, pathname);
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      className={cn(
        'group flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
        compact && 'shrink-0 gap-1.5 px-2.5 py-1.5 text-[13px]',
        active
          ? 'bg-accent text-accent-foreground font-medium'
          : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
      )}
    >
      <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : 'opacity-70')} strokeWidth={1.8} />
      <span className="whitespace-nowrap">{item.label}</span>
    </NavLink>
  );
}

export default function SideNav() {
  const { pathname } = useLocation();

  return (
    <>
      <nav
        aria-label="顶部导航"
        className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur lg:hidden"
      >
        <div className="flex items-center gap-1 overflow-x-auto px-3 py-2">
          {PRIMARY_NAV.map((item) => (
            <NavEntry key={item.path} item={item} pathname={pathname} compact />
          ))}
          <NavEntry item={SETTINGS_NAV} pathname={pathname} compact />
        </div>
      </nav>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-52 flex-col border-r border-border bg-sidebar px-3 py-6 lg:flex">
        <div className="px-3 pb-6">
          <p className="text-[15px] font-semibold tracking-[0.14em] text-foreground">ANGIE</p>
          <p className="mt-1 text-xs text-muted-foreground">个人工作与生活</p>
        </div>
        <nav aria-label="侧栏导航" className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {PRIMARY_NAV.map((item) => (
            <NavEntry key={item.path} item={item} pathname={pathname} />
          ))}
          <div className="mt-auto border-t border-border pt-3">
            <NavEntry item={SETTINGS_NAV} pathname={pathname} />
          </div>
        </nav>
      </aside>
    </>
  );
}
