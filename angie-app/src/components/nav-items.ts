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
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  path: string;
  label: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV: NavItem[] = [
  { path: '/', label: '首页', icon: LayoutDashboard },
  { path: '/todo', label: '待办', icon: ListChecks },
  { path: '/focus', label: '陪伴学习', icon: Timer },
  { path: '/schedule', label: '课程与计划', icon: CalendarDays },
  { path: '/notes', label: '灵感记', icon: Lightbulb },
  { path: '/ledger', label: '记账', icon: Wallet },
  { path: '/diet', label: '饮食', icon: UtensilsCrossed },
  { path: '/habits', label: '习惯', icon: Flame },
  { path: '/body', label: '身体', icon: TrendingUp },
];

export const SETTINGS_NAV: NavItem = {
  path: '/settings',
  label: '设置',
  icon: Settings,
};
