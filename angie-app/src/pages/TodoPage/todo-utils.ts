import { diffDays } from '@/lib/date';

export function dueLabel(dueDate: string | null, today: string): string {
  if (!dueDate) return '无截止';
  const delta = diffDays(dueDate, today);
  if (delta < 0) return `逾期 ${-delta} 天`;
  if (delta === 0) return '今天';
  if (delta === 1) return '明天';
  if (delta === 2) return '后天';
  return `${dueDate.slice(5, 7)}/${dueDate.slice(8, 10)}`;
}

export function isOverdue(dueDate: string | null, today: string): boolean {
  return dueDate !== null && diffDays(dueDate, today) < 0;
}
