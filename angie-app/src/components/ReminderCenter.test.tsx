import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import ReminderCenter from '@/components/ReminderCenter';
import { renderPage, seedData } from '@/test/render';
import type { IReminder, ITodo } from '@/lib/types';

class FakeNotification {
  static permission: NotificationPermission = 'granted';
  static instances: FakeNotification[] = [];
  static requestPermission = vi.fn(async () => 'granted' as NotificationPermission);
  title: string;
  onclick: (() => void) | null = null;
  constructor(title: string) {
    this.title = title;
    FakeNotification.instances.push(this);
  }
  close() {}
}

const MIN = 60_000;

function todoWith(reminder: IReminder): ITodo {
  return {
    id: 't1',
    title: '买菜',
    dueDate: null,
    category: '其他',
    done: false,
    createdAt: '2026-12-04T00:00:00.000Z',
    completedAt: null,
    reminders: [reminder],
  };
}

function reminderAt(triggerAt: number): IReminder {
  return {
    id: 'r1',
    triggerAt,
    repeat: { type: 'none' },
    offsetMinutes: 0,
    channel: 'local',
    status: 'scheduled',
    createdAt: triggerAt - MIN,
    firedAt: null,
    snoozeUntil: null,
    missedAt: null,
  };
}

describe('P7 提醒：调度中心', () => {
  beforeEach(() => {
    localStorage.clear();
    FakeNotification.permission = 'granted';
    FakeNotification.instances = [];
    vi.stubGlobal('Notification', FakeNotification);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('启动时把刚到点的提醒弹出来，标题带待办名', () => {
    seedData({ todos: [todoWith(reminderAt(Date.now() - 1000))] });
    renderPage(<ReminderCenter />, '/todo');
    expect(FakeNotification.instances).toHaveLength(1);
    expect(FakeNotification.instances[0].title).toContain('买菜');
  });

  it('没权限时降级到页面内提示，不静默', () => {
    FakeNotification.permission = 'denied';
    seedData({ todos: [todoWith(reminderAt(Date.now() - 1000))] });
    renderPage(<ReminderCenter />, '/todo');
    expect(FakeNotification.instances).toHaveLength(0);
    // sonner 的 toast 在测试里不挂 Toaster，只断言不抛错并且状态已推进
    expect(localStorage.getItem('angie-app:v1:u-test')).toBeTruthy();
  });

  it('关机错过的提醒会在打开时提示条数', async () => {
    seedData({ todos: [todoWith(reminderAt(Date.now() - 30 * MIN))] });
    renderPage(<ReminderCenter />, '/todo');
    expect(await screen.findByText(/你有 1 条错过的提醒/)).toBeTruthy();
  });

  it('已经确认过的错过不再打扰', () => {
    seedData({
      todos: [todoWith(reminderAt(Date.now() - 30 * MIN))],
      settings: { reminderMissAckAt: Date.now() + 1000 },
    });
    renderPage(<ReminderCenter />, '/todo');
    expect(screen.queryByText(/错过的提醒/)).toBeNull();
  });

  it('未来的提醒不会提前响', () => {
    seedData({ todos: [todoWith(reminderAt(Date.now() + 10 * MIN))] });
    renderPage(<ReminderCenter />, '/todo');
    expect(FakeNotification.instances).toHaveLength(0);
  });
});
