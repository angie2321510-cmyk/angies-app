import { describe, expect, it } from 'vitest';
import {
  addReminder,
  addTodo,
  clearReminders,
  createEmptyData,
  removeReminder,
  replaceReminder,
  snoozeTodoReminder,
  toggleTodo,
} from '@/store/mutations';

const at = (y: number, m: number, d: number, hh: number, mm: number): number =>
  new Date(y, m - 1, d, hh, mm, 0, 0).getTime();

function todoWithOneReminder() {
  const data = addTodo(
    createEmptyData(),
    { title: '买菜', dueDate: null, category: '其他' },
    '2026-12-04T09:00:00.000Z',
    [{ baseAt: at(2026, 12, 4, 20, 0) }],
  );
  return { data, todoId: data.todos[0].id };
}

describe('P7 待办提醒的数据操作', () => {
  it('新建待办时可以顺手挂一条提醒', () => {
    const { data } = todoWithOneReminder();
    expect(data.todos[0].reminders).toHaveLength(1);
    expect(data.todos[0].reminders?.[0].triggerAt).toBe(at(2026, 12, 4, 20, 0));
  });

  it('标记完成会清空提醒，取消完成不会把提醒变回来', () => {
    const { data, todoId } = todoWithOneReminder();
    const done = toggleTodo(data, todoId, '2026-12-04T10:00:00.000Z');
    expect(done.todos[0].reminders).toHaveLength(0);

    const undone = toggleTodo(done, todoId, '2026-12-04T11:00:00.000Z');
    expect(undone.todos[0].done).toBe(false);
    expect(undone.todos[0].reminders).toHaveLength(0);
  });

  it('改时间等于换一条新提醒，旧的那条不复存在', () => {
    const { data, todoId } = todoWithOneReminder();
    const oldId = data.todos[0].reminders?.[0].id ?? '';
    const next = replaceReminder(
      data,
      todoId,
      oldId,
      { baseAt: at(2026, 12, 5, 9, 0), offsetMinutes: 5 },
      '2026-12-04T12:00:00.000Z',
    );
    const list = next.todos[0].reminders ?? [];
    expect(list).toHaveLength(1);
    expect(list[0].id).not.toBe(oldId);
    expect(list[0].triggerAt).toBe(at(2026, 12, 5, 8, 55));
  });

  it('删除单条提醒与清空全部提醒', () => {
    const { data, todoId } = todoWithOneReminder();
    const withTwo = addReminder(
      data,
      todoId,
      { baseAt: at(2026, 12, 6, 9, 0) },
      '2026-12-04T12:00:00.000Z',
    );
    expect(withTwo.todos[0].reminders).toHaveLength(2);

    const firstId = withTwo.todos[0].reminders?.[0].id ?? '';
    const oneLeft = removeReminder(withTwo, todoId, firstId);
    expect(oneLeft.todos[0].reminders).toHaveLength(1);

    const none = clearReminders(oneLeft, todoId);
    expect(none.todos[0].reminders).toHaveLength(0);
  });

  it('稍后提醒会写成 snoozed 并给出 10 分钟后的时间', () => {
    const { data, todoId } = todoWithOneReminder();
    const reminderId = data.todos[0].reminders?.[0].id ?? '';
    const snoozed = snoozeTodoReminder(
      data,
      todoId,
      reminderId,
      '2026-12-04T20:00:00.000Z',
    );
    const r = snoozed.todos[0].reminders?.[0];
    expect(r?.status).toBe('snoozed');
    expect(r?.snoozeUntil).toBe(Date.parse('2026-12-04T20:10:00.000Z'));
  });
});
