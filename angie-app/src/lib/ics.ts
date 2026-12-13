import type { IReminder, ITodo, RepeatRule } from '@/lib/types';

/**
 * EXPORTS: buildIcs
 *
 * 把待办提醒导出成 .ics（iCalendar），双击就能导进 Windows「日历」/ Outlook / 手机日历。
 * 意义：浏览器关掉之后，网页没能力唤醒自己；交给系统日历，到点由操作系统弹提醒。
 *
 * 只导出「还没到点、还没完成」的提醒，避免导入后立刻炸出一堆历史通知。
 */

const CRLF = '\r\n';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** iCalendar 的时间是 UTC：20260506T070800Z */
function utcStamp(ms: number): string {
  const d = new Date(ms);
  return (
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}` +
    `T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`
  );
}

/** 文本字段里的 \ ; , 换行必须转义，否则日历客户端会解析失败 */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

const WEEKDAY_CODES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

function rruleFor(rule: RepeatRule): string | null {
  switch (rule.type) {
    case 'daily':
      return 'FREQ=DAILY';
    case 'weekly': {
      const days = rule.weekdays
        .filter((d) => d >= 1 && d <= 7)
        .map((d) => WEEKDAY_CODES[d - 1])
        .join(',');
      return days ? `FREQ=WEEKLY;BYDAY=${days}` : null;
    }
    case 'monthly':
      return `FREQ=MONTHLY;BYMONTHDAY=${Math.min(31, Math.max(1, rule.day))}`;
    case 'yearly':
      return `FREQ=YEARLY;BYMONTH=${Math.min(12, Math.max(1, rule.month))};BYMONTHDAY=${Math.min(
        31,
        Math.max(1, rule.day),
      )}`;
    default:
      return null;
  }
}

/** 一行超过 75 字节要折行，中文按 UTF-8 算，别按字符数 */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > 74) {
      parts.push(current);
      current = ch;
      bytes = size;
    } else {
      current += ch;
      bytes += size;
    }
  }
  if (current) parts.push(current);
  return parts.join(`${CRLF} `);
}

/** 到点应该响的时刻：稍后提醒的边缘情况按 snoozeUntil 算 */
function fireAt(r: IReminder): number | null {
  if (r.status === 'scheduled') return r.triggerAt;
  if (r.status === 'snoozed') return r.snoozeUntil;
  return null;
}

export function buildIcs(todos: ITodo[], now: number = Date.now()): { text: string; count: number } {
  const stamp = utcStamp(now);
  const events: string[] = [];
  let count = 0;

  for (const todo of todos) {
    if (todo.done) continue;
    for (const r of todo.reminders ?? []) {
      const at = fireAt(r);
      if (at === null || at < now) continue;
      const lines = [
        'BEGIN:VEVENT',
        `UID:${r.id}@angie-app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${utcStamp(at)}`,
        'DURATION:PT1M',
        `SUMMARY:${escapeText(todo.title)}`,
        `DESCRIPTION:${escapeText(`来自「我的工作与生活」的待办提醒 · ${todo.category}`)}`,
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${escapeText(todo.title)}`,
        'TRIGGER:-PT0M',
        'END:VALARM',
      ];
      const rule = rruleFor(r.repeat);
      if (rule) lines.push(`RRULE:${rule}`);
      lines.push('END:VEVENT');
      events.push(...lines);
      count += 1;
    }
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Angie App//Todo Reminder//CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText('我的工作与生活 · 待办提醒')}`,
    ...events,
    'END:VCALENDAR',
  ];

  return { text: lines.map(foldLine).join(CRLF) + CRLF, count };
}
