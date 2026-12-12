import { describe, expect, it } from 'vitest';
import {
  countMissedSince,
  fireReminder,
  formatReminderTime,
  makeReminder,
  nextOccurrence,
  reminderBaseAt,
  repeatLabel,
  runDueReminders,
  snoozeReminder,
  sweepMissed,
  wakeSnoozed,
} from '@/lib/reminders';
import { createEmptyData } from '@/store/mutations';
import type { IAppData, IReminder } from '@/lib/types';

const at = (y: number, m: number, d: number, hh: number, mm: number): number =>
  new Date(y, m - 1, d, hh, mm, 0, 0).getTime();

function withReminder(reminder: IReminder): IAppData {
  const data = createEmptyData();
  data.todos = [
    {
      id: 't1',
      title: '买菜',
      dueDate: null,
      category: '其他',
      done: false,
      createdAt: '2026-12-04T00:00:00.000Z',
      completedAt: null,
      reminders: [reminder],
    },
  ];
  return data;
}

describe('P7 提醒：时间换算与重复规则', () => {
  it('提前量从基准时间往前减，能回推出原定钟点', () => {
    const now = at(2026, 12, 4, 9, 0);
    const r = makeReminder({ baseAt: at(2026, 12, 4, 20, 0), offsetMinutes: 30 }, now);
    expect(r.triggerAt).toBe(at(2026, 12, 4, 19, 30));
    expect(reminderBaseAt(r)).toBe(at(2026, 12, 4, 20, 0));
    expect(r.status).toBe('scheduled');
  });

  it('每天：响过之后推到明天的同一钟点', () => {
    const base = at(2026, 12, 4, 20, 0);
    expect(nextOccurrence({ type: 'daily' }, base, base)).toBe(at(2026, 12, 5, 20, 0));
  });

  it('每周：只在选中的星期上出现', () => {
    // 2026-12-07 是周一
    const base = at(2026, 12, 7, 9, 0);
    const rule = { type: 'weekly' as const, weekdays: [1, 5] };
    expect(nextOccurrence(rule, base, base)).toBe(at(2026, 12, 11, 9, 0));
    expect(nextOccurrence(rule, base, at(2026, 12, 11, 9, 0))).toBe(at(2026, 12, 14, 9, 0));
  });

  it('每月 31 日遇到小月顺延到月末', () => {
    const base = at(2026, 1, 31, 9, 0);
    expect(nextOccurrence({ type: 'monthly', day: 31 }, base, base)).toBe(
      at(2026, 2, 28, 9, 0),
    );
  });

  it('每年 2 月 29 日在平年落到 2 月 28 日', () => {
    const base = at(2024, 2, 29, 8, 0);
    expect(nextOccurrence({ type: 'yearly', month: 2, day: 29 }, base, base)).toBe(
      at(2025, 2, 28, 8, 0),
    );
  });

  it('不重复返回 null', () => {
    expect(nextOccurrence({ type: 'none' }, at(2026, 12, 4, 20, 0), 0)).toBeNull();
  });
});

describe('P7 提醒：状态迁移', () => {
  it('单次提醒响过停在 fired，不会二次发送', () => {
    const now = at(2026, 12, 4, 20, 0);
    const r = makeReminder({ baseAt: now }, now);
    const fired = fireReminder(r, now);
    expect(fired.status).toBe('fired');
    expect(fired.firedAt).toBe(now);

    const data = withReminder(fired);
    expect(runDueReminders(data, now + 60_000).fired).toHaveLength(0);
  });

  it('每天响完后仍是 scheduled，但时间已经推到下一次', () => {
    const now = at(2026, 12, 4, 20, 0);
    const r = makeReminder({ baseAt: now, repeat: { type: 'daily' } }, now);
    const fired = fireReminder(r, now);
    expect(fired.status).toBe('scheduled');
    expect(fired.triggerAt).toBe(at(2026, 12, 5, 20, 0));
    expect(fired.firedAt).toBe(now);
  });

  it('稍后 10 分钟：snoozed 到点后再响一次', () => {
    const now = at(2026, 12, 4, 20, 0);
    const r = snoozeReminder(makeReminder({ baseAt: now }, now), now);
    expect(r.status).toBe('snoozed');
    expect(r.snoozeUntil).toBe(now + 10 * 60_000);

    const woken = wakeSnoozed(r, now + 10 * 60_000);
    expect(woken.status).toBe('fired');
    expect(woken.snoozeUntil).toBeNull();
  });

  it('同一时刻只算一次：跑完 tick 状态已推进，再跑不会重复', () => {
    const now = at(2026, 12, 4, 20, 0);
    const data = withReminder(makeReminder({ baseAt: now }, now));
    const first = runDueReminders(data, now);
    expect(first.fired).toHaveLength(1);
    expect(first.fired[0].kind).toBe('fire');
    const second = runDueReminders(first.data, now + 5_000);
    expect(second.fired).toHaveLength(0);
  });
});

describe('P7 提醒：错过与统计', () => {
  it('早于宽限期还没响的，启动时记成错过', () => {
    const due = at(2026, 12, 4, 20, 0);
    const data = withReminder(makeReminder({ baseAt: due }, due));
    const result = sweepMissed(data, due + 30 * 60_000);
    expect(result.count).toBe(1);
    expect(result.data.todos[0].reminders?.[0].status).toBe('missed');
  });

  it('刚过点不到宽限期的，不算错过，留给正常发送', () => {
    const due = at(2026, 12, 4, 20, 0);
    const data = withReminder(makeReminder({ baseAt: due }, due));
    const result = sweepMissed(data, due + 30_000);
    expect(result.count).toBe(0);
    expect(result.data.todos[0].reminders?.[0].status).toBe('scheduled');
  });

  it('重复提醒错过一次后跳到下一次，不会卡死', () => {
    const due = at(2026, 12, 4, 20, 0);
    const data = withReminder(
      makeReminder({ baseAt: due, repeat: { type: 'daily' } }, due),
    );
    const result = sweepMissed(data, at(2026, 12, 6, 8, 0));
    const r = result.data.todos[0].reminders?.[0];
    expect(result.count).toBe(1);
    expect(r?.status).toBe('scheduled');
    expect(r?.triggerAt).toBe(at(2026, 12, 6, 20, 0));
  });

  it('错过条数按「上次确认时间」之后计算', () => {
    const due = at(2026, 12, 4, 20, 0);
    const data = withReminder(makeReminder({ baseAt: due }, due));
    const swept = sweepMissed(data, due + 10 * 60_000).data;
    expect(countMissedSince(swept, 0)).toBe(1);
    expect(countMissedSince(swept, due + 10 * 60_000)).toBe(0);
  });
});

describe('P7 提醒：文案', () => {
  it('今天 / 明天 / 具体日期', () => {
    const now = at(2026, 12, 4, 12, 0);
    expect(formatReminderTime(at(2026, 12, 4, 19, 30), now)).toBe('今天 19:30');
    expect(formatReminderTime(at(2026, 12, 5, 9, 0), now)).toBe('明天 09:00');
    expect(formatReminderTime(at(2026, 12, 9, 9, 0), now)).toBe('12月9日 09:00');
  });

  it('重复规则的中文说法', () => {
    expect(repeatLabel({ type: 'none' })).toBe('不重复');
    expect(repeatLabel({ type: 'daily' })).toBe('每天');
    expect(repeatLabel({ type: 'weekly', weekdays: [1, 3] })).toBe('每周一、三');
    expect(repeatLabel({ type: 'monthly', day: 5 })).toBe('每月 5 日');
    expect(repeatLabel({ type: 'yearly', month: 3, day: 8 })).toBe('每年 3 月 8 日');
  });
});
