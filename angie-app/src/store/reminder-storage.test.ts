import { beforeEach, describe, expect, it } from 'vitest';
import { loadData, parseImport, storageKeyFor } from '@/store/storage';
import { createEmptyData } from '@/store/mutations';

const USER = 'u-legacy';

function legacyTodo(extra: Record<string, unknown> = {}) {
  return {
    id: 't-old',
    title: '老待办',
    dueDate: '2026-12-01',
    category: '作业',
    done: false,
    createdAt: '2026-11-30T00:00:00.000Z',
    completedAt: null,
    ...extra,
  };
}

describe('P7 提醒：老数据兼容', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('存档里的待办没有 reminders 字段，读取后补成空数组', () => {
    const data = { ...createEmptyData(), todos: [legacyTodo()] };
    localStorage.setItem(storageKeyFor(USER), JSON.stringify(data));

    const result = loadData(USER);
    expect(result.recovered).toBe(false);
    expect(result.data.todos[0].title).toBe('老待办');
    expect(result.data.todos[0].reminders).toEqual([]);
  });

  it('导入旧备份同样不会因为缺字段报错', () => {
    const backup = JSON.stringify({ ...createEmptyData(), todos: [legacyTodo()] });
    const parsed = parseImport(backup);
    expect(parsed.todos[0].reminders).toEqual([]);
  });

  it('带着提醒的新存档能原样读回来', () => {
    const data = {
      ...createEmptyData(),
      todos: [
        legacyTodo({
          reminders: [
            {
              id: 'r1',
              triggerAt: Date.parse('2026-12-05T12:00:00.000Z'),
              repeat: { type: 'daily' },
              offsetMinutes: 0,
              channel: 'local',
              status: 'scheduled',
              createdAt: Date.parse('2026-12-04T12:00:00.000Z'),
              firedAt: null,
              snoozeUntil: null,
              missedAt: null,
            },
          ],
        }),
      ],
    };
    localStorage.setItem(storageKeyFor(USER), JSON.stringify(data));
    const result = loadData(USER);
    expect(result.data.todos[0].reminders?.[0].repeat.type).toBe('daily');
  });

  it('缺字段的脏提醒会被补默认值，不会让页面崩', () => {
    const data = {
      ...createEmptyData(),
      todos: [legacyTodo({ reminders: [{ id: 'r2', triggerAt: 0 }] })],
    };
    localStorage.setItem(storageKeyFor(USER), JSON.stringify(data));
    const reminder = loadData(USER).data.todos[0].reminders?.[0];
    expect(reminder?.status).toBe('scheduled');
    expect(reminder?.snoozeUntil).toBeNull();
    expect(reminder?.missedAt).toBeNull();
  });
});
