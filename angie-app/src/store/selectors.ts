import { addDaysStr, diffDays, endOfWeekStr, startOfWeekStr, weekdayMon } from '@/lib/date';
import type {
  IAppData,
  IBodyRecord,
  IHabit,
  ILedgerEntry,
  IMeal,
  ITodo,
} from '@/lib/types';

/**
 * EXPORTS: periodTime, groupTodos, countTodayTodo, buildTodayTimeline,
 * sumMeals, last7DaysKcal, mealsBySlot, ledgerInRange, ledgerSummary,
 * categoryBreakdown, weeklyLedger, habitStreak, lastNDays, bodyStats,
 * todayCourses, TargetKcal, readKcalTarget, parseTargetWeight, readTargetWeight
 */

/** 目标区间（千卡）——默认值；用户改过的存在 settings.kcalTarget 里 */
export const TargetKcal = { min: 1200, max: 1450, scale: 1800 } as const;

/** 每日热量目标允许的范围 */
export const KCAL_MIN = 800;
export const KCAL_MAX = 4000;

export interface KcalTarget {
  min: number;
  max: number;
  /** 进度条的满格值，比上限再留一点余量 */
  scale: number;
}

/** 校验一个热量目标；不合法返回 null */
export function parseKcalTarget(min: unknown, max: unknown): { min: number; max: number } | null {
  const lo = typeof min === 'number' ? min : Number(String(min ?? '').trim());
  const hi = typeof max === 'number' ? max : Number(String(max ?? '').trim());
  if (!Number.isInteger(lo) || !Number.isInteger(hi)) return null;
  if (lo < KCAL_MIN || hi > KCAL_MAX) return null;
  if (lo >= hi) return null;
  return { min: lo, max: hi };
}

/** 满格值：默认 1800，上限调高时跟着放宽，留 200 千卡余量并取整到 50 */
export function kcalScale(max: number): number {
  return Math.max(TargetKcal.scale, Math.ceil((max + 200) / 50) * 50);
}

/** 从存档读热量目标，没设过或存坏了用默认 */
export function readKcalTarget(settings: Record<string, unknown> | undefined): KcalTarget {
  const raw = settings?.kcalTarget as { min?: unknown; max?: unknown } | undefined;
  const parsed = parseKcalTarget(raw?.min, raw?.max) ?? {
    min: TargetKcal.min,
    max: TargetKcal.max,
  };
  return { ...parsed, scale: kcalScale(parsed.max) };
}

export interface PeriodTime {
  startMin: number;
  endMin: number;
  start: string;
  end: string;
}

function hm(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 第 n 节：08:00 起，45 分钟一节，课间 10 分钟 */
export function periodTime(n: number): PeriodTime {
  const startMin = 8 * 60 + (n - 1) * 55;
  return {
    startMin,
    endMin: startMin + 45,
    start: hm(startMin),
    end: hm(startMin + 45),
  };
}

/* ---------------- 待办分组 ---------------- */

export interface TodoGroups {
  overdue: ITodo[];
  today: ITodo[];
  week: ITodo[];
  later: ITodo[];
}

export function groupTodos(todos: ITodo[], today: string): TodoGroups {
  const weekEnd = endOfWeekStr(today);
  const groups: TodoGroups = { overdue: [], today: [], week: [], later: [] };
  for (const t of todos) {
    if (t.done) continue;
    if (!t.dueDate) {
      groups.later.push(t);
      continue;
    }
    const delta = diffDays(t.dueDate, today);
    if (delta < 0) groups.overdue.push(t);
    else if (delta === 0) groups.today.push(t);
    else if (t.dueDate <= weekEnd) groups.week.push(t);
    else groups.later.push(t);
  }
  groups.overdue.sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  groups.today.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  groups.week.sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  return groups;
}

export function countTodayTodo(
  todos: ITodo[],
  today: string,
): { done: number; total: number } {
  const due = todos.filter((t) => t.dueDate === today);
  return { done: due.filter((t) => t.done).length, total: due.length };
}

/* ---------------- 今日时间线 ---------------- */

export type TimelineKind = 'course' | 'plan' | 'todo';

export interface ITimelineItem {
  key: string;
  kind: TimelineKind;
  title: string;
  meta: string;
  order: number;
  overdueDays?: number;
  done?: boolean;
}

export function todayCourses(data: IAppData, today: string) {
  const wd = weekdayMon(today) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  return data.courses
    .filter((c) => c.weekday === wd)
    .sort((a, b) => a.period - b.period);
}

export function buildTodayTimeline(data: IAppData, today: string): ITimelineItem[] {
  const items: ITimelineItem[] = [];

  for (const c of todayCourses(data, today)) {
    const t = periodTime(c.period);
    items.push({
      key: `course-${c.id}`,
      kind: 'course',
      title: c.name,
      meta: `第 ${c.period} 节 · ${t.start}–${t.end}${c.location ? ` · ${c.location}` : ''}`,
      order: t.startMin,
    });
  }

  const plans = data.studyPlans
    .filter((p) => p.date === today)
    .map((p, i) => ({ p, i }));
  for (const { p, i } of plans) {
    items.push({
      key: `plan-${p.id}`,
      kind: 'plan',
      title: p.content,
      meta: p.minutes ? `计划学习 ${p.minutes} 分钟` : '学习计划',
      order: 2000 + i,
      done: p.done,
    });
  }

  const todayTodos = data.todos
    .filter((t) => t.dueDate === today)
    .map((t, i) => ({ t, i }));
  for (const { t, i } of todayTodos) {
    items.push({
      key: `todo-today-${t.id}`,
      kind: 'todo',
      title: t.title,
      meta: t.category,
      order: 3000 + i,
      done: t.done,
    });
  }

  const overdue = data.todos.filter(
    (t) => !t.done && t.dueDate !== null && diffDays(t.dueDate, today) < 0,
  );
  for (const t of overdue) {
    const days = diffDays(today, t.dueDate ?? today);
    items.push({
      key: `todo-overdue-${t.id}`,
      kind: 'todo',
      title: t.title,
      meta: t.category,
      order: -10000 - days,
      overdueDays: days,
    });
  }

  return items.sort((a, b) => a.order - b.order);
}

/* ---------------- 饮食 ---------------- */

export function sumMeals(meals: IMeal[], date: string): number {
  return Math.round(
    meals.filter((m) => m.date === date).reduce((acc, m) => acc + m.kcal, 0),
  );
}

export function last7DaysKcal(meals: IMeal[], today: string): { date: string; kcal: number }[] {
  return lastNDays(today, 7).map((date) => ({ date, kcal: sumMeals(meals, date) }));
}

export function mealsBySlot(meals: IMeal[], date: string): Record<string, IMeal[]> {
  const result: Record<string, IMeal[]> = {
    早餐: [],
    午餐: [],
    晚餐: [],
    加餐: [],
  };
  for (const m of meals) {
    if (m.date !== date) continue;
    (result[m.slot] ??= []).push(m);
  }
  return result;
}

/* ---------------- 记账 ---------------- */

export type LedgerRange = 'thisMonth' | 'lastMonth' | 'all';

export function lastNDays(today: string, n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(addDaysStr(today, -i));
  return out;
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function ledgerInRange(
  ledger: ILedgerEntry[],
  range: LedgerRange,
  today: string,
): ILedgerEntry[] {
  if (range === 'all') return ledger;
  const thisMonth = today.slice(0, 7);
  const target = range === 'thisMonth' ? thisMonth : shiftMonth(thisMonth, -1);
  return ledger.filter((e) => e.date.slice(0, 7) === target);
}

export interface LedgerSummary {
  income: number;
  expense: number;
  balance: number;
}

export function ledgerSummary(
  ledger: ILedgerEntry[],
  range: LedgerRange,
  today: string,
): LedgerSummary {
  const rows = ledgerInRange(ledger, range, today);
  let income = 0;
  let expense = 0;
  for (const e of rows) {
    if (e.type === '收入') income += e.amount;
    else expense += e.amount;
  }
  return {
    income: Math.round(income * 100) / 100,
    expense: Math.round(expense * 100) / 100,
    balance: Math.round((income - expense) * 100) / 100,
  };
}

export interface CategorySlice {
  category: string;
  amount: number;
  ratio: number;
}

export function categoryBreakdown(
  ledger: ILedgerEntry[],
  range: LedgerRange,
  today: string,
): CategorySlice[] {
  const rows = ledgerInRange(ledger, range, today).filter((e) => e.type === '支出');
  const map = new Map<string, number>();
  for (const e of rows) map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
  const total = [...map.values()].reduce((a, b) => a + b, 0);
  return [...map.entries()]
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100,
      ratio: total > 0 ? amount / total : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function weeklyLedger(
  ledger: ILedgerEntry[],
  today: string,
): { income: number; expense: number; balance: number } {
  const start = startOfWeekStr(today);
  const end = endOfWeekStr(today);
  const rows = ledger.filter((e) => e.date >= start && e.date <= end);
  let income = 0;
  let expense = 0;
  for (const e of rows) {
    if (e.type === '收入') income += e.amount;
    else expense += e.amount;
  }
  return {
    income: Math.round(income * 100) / 100,
    expense: Math.round(expense * 100) / 100,
    balance: Math.round((income - expense) * 100) / 100,
  };
}

/** 按天分组，日期倒序 */
export function ledgerByDay(rows: ILedgerEntry[]): { date: string; entries: ILedgerEntry[]; income: number; expense: number }[] {
  const map = new Map<string, ILedgerEntry[]>();
  for (const e of rows) {
    const list = map.get(e.date) ?? [];
    list.push(e);
    map.set(e.date, list);
  }
  return [...map.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, entries]) => {
      let income = 0;
      let expense = 0;
      for (const e of entries) {
        if (e.type === '收入') income += e.amount;
        else expense += e.amount;
      }
      return {
        date,
        entries: entries.slice().sort((a, b) => b.amount - a.amount),
        income: Math.round(income * 100) / 100,
        expense: Math.round(expense * 100) / 100,
      };
    });
}

/* ---------------- 习惯 ---------------- */

export function habitStreak(habit: IHabit, today: string): number {
  const set = new Set(habit.checkins);
  let cursor = set.has(today) ? today : addDaysStr(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n += 1;
    cursor = addDaysStr(cursor, -1);
  }
  return n;
}

/* ---------------- 身体 ---------------- */

export const TARGET_WEIGHT = 105;

/** 目标体重允许的范围（斤），超出就当输入无效 */
export const TARGET_WEIGHT_MIN = 30;
export const TARGET_WEIGHT_MAX = 300;

/** 把输入收敛成合法目标体重；不合法返回 null（表单用它做校验） */
export function parseTargetWeight(value: unknown): number | null {
  const num = typeof value === 'number' ? value : Number(String(value ?? '').trim());
  if (!Number.isFinite(num)) return null;
  if (num < TARGET_WEIGHT_MIN || num > TARGET_WEIGHT_MAX) return null;
  return Math.round(num * 10) / 10;
}

/** 从存档 settings 里读目标体重；没设过或存坏了都回落到默认 105 */
export function readTargetWeight(settings: Record<string, unknown>): number {
  return parseTargetWeight(settings?.targetWeight) ?? TARGET_WEIGHT;
}

export interface BodyStats {
  current: number | null;
  gapToTarget: number | null;
  weekDelta: number | null;
}

export function bodyStats(
  records: IBodyRecord[],
  today: string,
  targetWeight: number = TARGET_WEIGHT,
): BodyStats {
  if (records.length === 0) {
    return { current: null, gapToTarget: null, weekDelta: null };
  }
  const sorted = records.slice().sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1];
  const target = addDaysStr(today, -7);
  const before = sorted.filter((r) => r.date <= target);
  const baseline = before.length > 0 ? before[before.length - 1] : null;
  return {
    current: latest.weight,
    gapToTarget: Math.round((latest.weight - targetWeight) * 10) / 10,
    weekDelta: baseline
      ? Math.round((latest.weight - baseline.weight) * 10) / 10
      : null,
  };
}

/** 近 N 天体重序列（按日期升序，缺失日期不补点） */
export function weightSeries(records: IBodyRecord[], today: string, days = 30) {
  const from = addDaysStr(today, -(days - 1));
  return records
    .filter((r) => r.date >= from && r.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
}
