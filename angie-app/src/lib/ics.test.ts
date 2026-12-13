import { describe, expect, it } from 'vitest';
import { buildIcs } from '@/lib/ics';
import type { IReminder, ITodo, RepeatRule } from '@/lib/types';

const NOW = new Date(2030, 4, 6, 12, 0, 0, 0).getTime();

function reminder(over: Partial<IReminder> = {}): IReminder {
  return {
    id: 'r1',
    triggerAt: new Date(2030, 4, 6, 19, 0, 0, 0).getTime(),
    repeat: { type: 'none' },
    offsetMinutes: 0,
    channel: 'local',
    status: 'scheduled',
    createdAt: NOW,
    firedAt: null,
    snoozeUntil: null,
    missedAt: null,
    ...over,
  };
}

function todo(over: Partial<ITodo> = {}): ITodo {
  return {
    id: 't1',
    title: '买菜',
    dueDate: '2030-05-06',
    category: '生活',
    done: false,
    createdAt: '2030-05-01T00:00:00.000Z',
    completedAt: null,
    reminders: [reminder()],
    ...over,
  };
}

function rrule(rule: RepeatRule): string {
  const { text } = buildIcs([todo({ reminders: [reminder({ repeat: rule })] })], NOW);
  return text;
}

describe('P9 导出到系统日历', () => {
  it('把未来的提醒写成一条事件，时间是 UTC', () => {
    const { text, count } = buildIcs([todo()], NOW);
    expect(count).toBe(1);
    expect(text).toContain('BEGIN:VCALENDAR');
    // 本地 2030-05-06 19:00（东八区）→ UTC 11:00
    expect(text).toContain('DTSTART:20300506T110000Z');
    expect(text).toContain('SUMMARY:买菜');
    expect(text).toContain('TRIGGER:-PT0M');
    expect(text).toContain('END:VCALENDAR');
  });

  it('已完成的待办、已经到点的提醒都不导出', () => {
    const done = todo({ id: 't2', done: true });
    const past = todo({ id: 't3', reminders: [reminder({ triggerAt: NOW - 60_000 })] });
    const { count } = buildIcs([done, past], NOW);
    expect(count).toBe(0);
  });

  it('稍后提醒按 snoozeUntil 那一刻导出', () => {
    const at = new Date(2030, 4, 6, 20, 30, 0, 0).getTime();
    const { text } = buildIcs(
      [todo({ reminders: [reminder({ status: 'snoozed', snoozeUntil: at })] })],
      NOW,
    );
    expect(text).toContain(`DTSTART:${'20300506T123000Z'}`);
  });

  it('重复规则翻译成 RRULE', () => {
    expect(rrule({ type: 'daily' })).toContain('RRULE:FREQ=DAILY');
    expect(rrule({ type: 'weekly', weekdays: [1, 3] })).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE');
    expect(rrule({ type: 'monthly', day: 15 })).toContain('RRULE:FREQ=MONTHLY;BYMONTHDAY=15');
    expect(rrule({ type: 'yearly', month: 3, day: 8 })).toContain(
      'RRULE:FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=8',
    );
  });

  it('标题里的逗号分号会转义，超长行会折行', () => {
    const { text } = buildIcs([todo({ title: '写周报,把上周的;一起补上' })], NOW);
    expect(text).toContain('SUMMARY:写周报\\,把上周的\\;一起补上');

    const long = buildIcs([todo({ title: '很长很长的待办标题'.repeat(8) })], NOW);
    expect(long.text).toContain('\r\n ');
    for (const line of long.text.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(76);
    }
  });
});
