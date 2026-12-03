// EXPORTS: toDateStr, todayStr, parseDateStr, addDays, addDaysStr, diffDays,
// startOfWeekStr, endOfWeekStr, weekdayMon, monthGrid, formatMonthTitle, relativeTime, fmtHM

const DAY_MS = 24 * 60 * 60 * 1000;

/** 本地日期字符串 YYYY-MM-DD。禁止用 toISOString，会因 UTC 偏移差一天。 */
export function toDateStr(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

/** 解析为当地 00:00 的 Date */
export function parseDateStr(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDays(d: Date, n: number): Date {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  next.setDate(next.getDate() + n);
  return next;
}

export function addDaysStr(s: string, n: number): string {
  return toDateStr(addDays(parseDateStr(s), n));
}

/** a - b，单位天。a 晚于 b 为正数。 */
export function diffDays(a: string, b: string): number {
  const ta = parseDateStr(a).getTime();
  const tb = parseDateStr(b).getTime();
  return Math.round((ta - tb) / DAY_MS);
}

/** 周一为 1，周日为 7 */
export function weekdayMon(s: string): number {
  const idx = parseDateStr(s).getDay();
  return idx === 0 ? 7 : idx;
}

/** 所在周的周一 */
export function startOfWeekStr(s: string): string {
  return addDaysStr(s, -(weekdayMon(s) - 1));
}

/** 所在周的周日 */
export function endOfWeekStr(s: string): string {
  return addDaysStr(startOfWeekStr(s), 6);
}

/**
 * 月历网格：返回 6 行 × 7 列（周一为每行第一列）的日期字符串。
 * month 为 1-12。
 */
export function monthGrid(year: number, month: number): string[][] {
  const first = new Date(year, month - 1, 1);
  const firstStr = toDateStr(first);
  const gridStart = startOfWeekStr(firstStr);
  const rows: string[][] = [];
  for (let r = 0; r < 6; r += 1) {
    const row: string[] = [];
    for (let c = 0; c < 7; c += 1) {
      row.push(addDaysStr(gridStart, r * 7 + c));
    }
    rows.push(row);
  }
  return rows;
}

export function formatMonthTitle(year: number, month: number): string {
  return `${year} 年 ${month} 月`;
}

/** 分钟数转 HH:mm */
export function fmtHM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 相对时间：今天 / 昨天 / N 天前 / YYYY-MM-DD */
export function relativeTime(iso: string, today: string = todayStr()): string {
  const d = new Date(iso);
  const day = toDateStr(d);
  const delta = diffDays(today, day);
  if (delta === 0) return '今天';
  if (delta === 1) return '昨天';
  if (delta > 1 && delta < 30) return `${delta} 天前`;
  return day;
}
