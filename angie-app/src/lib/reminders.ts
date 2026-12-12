import type { IAppData, IReminder, ITodo, ReminderInput, RepeatRule } from '@/lib/types';
import { newId } from '@/lib/id';

/**
 * EXPORTS: REMINDER_GRACE_MS, SNOOZE_MINUTES, OFFSET_OPTIONS, WEEKDAY_LABELS,
 * reminderBaseAt, nextOccurrence, makeReminder, fireReminder, snoozeReminder,
 * wakeSnoozed, missReminder, isReminderDue, isReminderOverdue, repeatLabel,
 * formatReminderTime, normalizeTodos, runDueReminders, sweepMissed, countMissedSince,
 * toLocalInputValue, fromLocalInputValue, DueReminder
 */

const MINUTE = 60 * 1000;

/** 到点后超过这个宽限才被看到，就算「错过」，不再补响，只进汇总 */
export const REMINDER_GRACE_MS = 2 * MINUTE;

/** 「稍后提醒」固定延迟 */
export const SNOOZE_MINUTES = 10;

export const OFFSET_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 0, label: '准时' },
  { value: 5, label: '提前 5 分钟' },
  { value: 30, label: '提前 30 分钟' },
  { value: 60, label: '提前 1 小时' },
  { value: 1440, label: '提前 1 天' },
];

export const WEEKDAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

/** 周一为 1，周日为 7；JS 的 getDay() 周日是 0 */
function weekdayOf(d: Date): number {
  const w = d.getDay();
  return w === 0 ? 7 : w;
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** 把「响铃时间」还原成「用户设定的那个钟点」 */
export function reminderBaseAt(r: IReminder): number {
  return r.triggerAt + r.offsetMinutes * MINUTE;
}

/**
 * 下一个严格晚于 after 的基准时间。
 * 全部按设备本地时区算：跨月用 daysInMonth 兜住 31 号，跨年用闰年判断。
 */
export function nextOccurrence(
  rule: RepeatRule,
  baseAt: number,
  after: number,
): number | null {
  if (rule.type === 'none') return null;

  const base = new Date(baseAt);
  const hh = base.getHours();
  const mm = base.getMinutes();
  const ss = base.getSeconds();

  if (rule.type === 'daily') {
    const cur = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hh, mm, ss, 0);
    let guard = 0;
    while (cur.getTime() <= after && guard < 5000) {
      cur.setDate(cur.getDate() + 1);
      guard += 1;
    }
    return cur.getTime();
  }

  if (rule.type === 'weekly') {
    const days = rule.weekdays.filter((d) => d >= 1 && d <= 7);
    if (days.length === 0) return null;
    const cur = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hh, mm, ss, 0);
    let guard = 0;
    while (guard < 5000) {
      if (days.includes(weekdayOf(cur)) && cur.getTime() > after) return cur.getTime();
      cur.setDate(cur.getDate() + 1);
      guard += 1;
    }
    return null;
  }

  if (rule.type === 'monthly') {
    const day = Math.min(Math.max(1, Math.round(rule.day)), 31);
    const cur = new Date(base.getFullYear(), base.getMonth(), 1, hh, mm, ss, 0);
    let guard = 0;
    while (guard < 600) {
      const target = Math.min(day, daysInMonth(cur.getFullYear(), cur.getMonth()));
      const candidate = new Date(cur.getFullYear(), cur.getMonth(), target, hh, mm, ss, 0);
      if (candidate.getTime() > after) return candidate.getTime();
      cur.setMonth(cur.getMonth() + 1);
      guard += 1;
    }
    return null;
  }

  const month = Math.min(Math.max(1, Math.round(rule.month)), 12) - 1;
  const day = Math.min(Math.max(1, Math.round(rule.day)), 31);
  const cur = new Date(base.getFullYear(), month, 1, hh, mm, ss, 0);
  let guard = 0;
  while (guard < 200) {
    const target = Math.min(day, daysInMonth(cur.getFullYear(), month));
    const candidate = new Date(cur.getFullYear(), month, target, hh, mm, ss, 0);
    if (candidate.getTime() > after) return candidate.getTime();
    cur.setFullYear(cur.getFullYear() + 1);
    guard += 1;
  }
  return null;
}

export function makeReminder(input: ReminderInput, now: number = Date.now()): IReminder {
  const offsetMinutes = input.offsetMinutes ?? 0;
  return {
    id: newId(),
    triggerAt: input.baseAt - offsetMinutes * MINUTE,
    repeat: input.repeat ?? { type: 'none' },
    offsetMinutes,
    channel: input.channel ?? 'local',
    status: 'scheduled',
    createdAt: now,
    firedAt: null,
    snoozeUntil: null,
    missedAt: null,
  };
}

/**
 * 响过一次之后的状态迁移。
 * 重复提醒：把 triggerAt 推到下一个未来时刻，状态回到 scheduled，历史不堆。
 * 单次提醒：停在 fired，等用户处理。
 */
export function fireReminder(r: IReminder, now: number): IReminder {
  if (r.repeat.type === 'none') {
    return { ...r, status: 'fired', firedAt: now, snoozeUntil: null };
  }
  const nextBase = nextOccurrence(r.repeat, reminderBaseAt(r), now);
  if (nextBase === null) {
    return { ...r, status: 'fired', firedAt: now, snoozeUntil: null };
  }
  return {
    ...r,
    status: 'scheduled',
    triggerAt: nextBase - r.offsetMinutes * MINUTE,
    firedAt: now,
    snoozeUntil: null,
  };
}

export function snoozeReminder(r: IReminder, now: number): IReminder {
  return { ...r, status: 'snoozed', snoozeUntil: now + SNOOZE_MINUTES * MINUTE };
}

/** 稍后的时间到了：再响一次。重复提醒的 triggerAt 已在首次响时推过，这里不重复推进 */
export function wakeSnoozed(r: IReminder, now: number): IReminder {
  return {
    ...r,
    status: r.repeat.type === 'none' ? 'fired' : 'scheduled',
    firedAt: now,
    snoozeUntil: null,
  };
}

/** 判定为错过：单次提醒停在 missed 等用户看；重复提醒跳到下一次 */
export function missReminder(r: IReminder, now: number): IReminder {
  if (r.repeat.type === 'none') {
    return { ...r, status: 'missed', missedAt: now };
  }
  const nextBase = nextOccurrence(r.repeat, reminderBaseAt(r), now);
  return {
    ...r,
    status: 'scheduled',
    triggerAt: nextBase === null ? r.triggerAt : nextBase - r.offsetMinutes * MINUTE,
    missedAt: now,
  };
}

export function isReminderDue(r: IReminder, now: number): boolean {
  if (r.status === 'scheduled') return r.triggerAt <= now;
  if (r.status === 'snoozed') return r.snoozeUntil !== null && r.snoozeUntil <= now;
  return false;
}

export function isReminderOverdue(
  r: IReminder,
  now: number,
  graceMs: number = REMINDER_GRACE_MS,
): boolean {
  return r.status === 'scheduled' && r.triggerAt < now - graceMs;
}

export function repeatLabel(rule: RepeatRule): string {
  switch (rule.type) {
    case 'daily':
      return '每天';
    case 'weekly': {
      const days = rule.weekdays
        .filter((d) => d >= 1 && d <= 7)
        .map((d) => WEEKDAY_LABELS[d - 1])
        .join('、');
      return days ? `每周${days}` : '每周';
    }
    case 'monthly':
      return `每月 ${rule.day} 日`;
    case 'yearly':
      return `每年 ${rule.month} 月 ${rule.day} 日`;
    default:
      return '不重复';
  }
}

/** 「今天 19:30 / 明天 09:00 / 12月8日 09:00」 */
export function formatReminderTime(ms: number, now: number = Date.now()): string {
  const d = new Date(ms);
  const base = new Date(now);
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const sameDay =
    d.getFullYear() === base.getFullYear() &&
    d.getMonth() === base.getMonth() &&
    d.getDate() === base.getDate();
  if (sameDay) return `今天 ${hm}`;
  const tomorrow = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1);
  const isTomorrow =
    d.getFullYear() === tomorrow.getFullYear() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getDate() === tomorrow.getDate();
  if (isTomorrow) return `明天 ${hm}`;
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`;
}

function normalizeReminder(r: IReminder): IReminder {
  return {
    ...r,
    status: r.status ?? 'scheduled',
    createdAt: r.createdAt ?? 0,
    firedAt: r.firedAt ?? null,
    snoozeUntil: r.snoozeUntil ?? null,
    missedAt: r.missedAt ?? null,
  };
}

/** 老存档没有 reminders 字段，读进来先补齐，后续代码就不用到处判空 */
export function normalizeTodos(todos: ITodo[]): ITodo[] {
  return todos.map((todo) => {
    const list = Array.isArray(todo.reminders) ? todo.reminders : [];
    return { ...todo, reminders: list.map(normalizeReminder) };
  });
}

export interface DueReminder {
  todoId: string;
  todoTitle: string;
  reminder: IReminder;
  /** fire = 正常到点；snooze = 稍后提醒的时间到了 */
  kind: 'fire' | 'snooze';
}

/** 把到点的提醒一次性推进到下一状态，并返回这次应该响哪些 */
export function runDueReminders(
  data: IAppData,
  now: number,
): { data: IAppData; fired: DueReminder[] } {
  const fired: DueReminder[] = [];
  const todos = data.todos.map((todo) => {
    let changed = false;
    const reminders = (todo.reminders ?? []).map((r) => {
      if (r.status === 'scheduled' && r.triggerAt <= now) {
        changed = true;
        fired.push({ todoId: todo.id, todoTitle: todo.title, reminder: r, kind: 'fire' });
        return fireReminder(r, now);
      }
      if (r.status === 'snoozed' && r.snoozeUntil !== null && r.snoozeUntil <= now) {
        changed = true;
        fired.push({ todoId: todo.id, todoTitle: todo.title, reminder: r, kind: 'snooze' });
        return wakeSnoozed(r, now);
      }
      return r;
    });
    return changed ? { ...todo, reminders } : todo;
  });
  return { data: fired.length > 0 ? { ...data, todos } : data, fired };
}

/** 启动时扫一遍：早于宽限期还没响的，记一笔错过 */
export function sweepMissed(
  data: IAppData,
  now: number,
  graceMs: number = REMINDER_GRACE_MS,
): { data: IAppData; count: number } {
  let count = 0;
  const todos = data.todos.map((todo) => {
    let changed = false;
    const reminders = (todo.reminders ?? []).map((r) => {
      if (isReminderOverdue(r, now, graceMs)) {
        changed = true;
        count += 1;
        return missReminder(r, now);
      }
      return r;
    });
    return changed ? { ...todo, reminders } : todo;
  });
  return { data: count > 0 ? { ...data, todos } : data, count };
}

/** 还没被「知道了」消掉的错过条数 */
export function countMissedSince(data: IAppData, ackAt: number): number {
  let count = 0;
  for (const todo of data.todos) {
    for (const r of todo.reminders ?? []) {
      if (r.missedAt !== null && r.missedAt > ackAt && r.status !== 'dismissed') count += 1;
    }
  }
  return count;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** 转成 <input type="datetime-local"> 认识的本地时间字符串 */
export function toLocalInputValue(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** 反过来：按本地时区解析，不走 UTC */
export function fromLocalInputValue(value: string): number | null {
  if (!value) return null;
  const [datePart, timePart] = value.split('T');
  if (!datePart || !timePart) return null;
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  return new Date(y, m - 1, d, hh, mm, 0, 0).getTime();
}

