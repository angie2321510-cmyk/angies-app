import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import TodoPage from '@/pages/TodoPage/TodoPage';
import { TEST_USER, renderPage, seedData } from '@/test/render';
import { storageKeyFor } from '@/store/storage';
import type { IReminder, ITodo } from '@/lib/types';

const TODAY = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const d = (offset: number) => {
  const t = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + offset);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};

function reminderAt(baseAt: number): IReminder {
  return {
    id: 'r1',
    triggerAt: baseAt,
    repeat: { type: 'none' },
    offsetMinutes: 0,
    channel: 'local',
    status: 'scheduled',
    createdAt: Date.now(),
    firedAt: null,
    snoozeUntil: null,
    missedAt: null,
  };
}

function makeTodo(p: Partial<ITodo> & { id: string; title: string }): ITodo {
  return {
    dueDate: d(0),
    category: '作业',
    done: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    completedAt: null,
    ...p,
  };
}

function storedTodos(): ITodo[] {
  const raw = localStorage.getItem(storageKeyFor(TEST_USER.id));
  return raw ? (JSON.parse(raw) as { todos: ITodo[] }).todos : [];
}

function form() {
  return within(screen.getByRole('form', { name: '新建待办' }));
}

describe('P7 待办提醒的界面入口', () => {
  it('新建待办时可以顺手设提醒，列表上出现铃铛时间', async () => {
    const user = userEvent.setup();
    renderPage(<TodoPage />);

    await user.type(form().getByLabelText('待办标题'), '买菜');
    await user.click(form().getByRole('button', { name: '设置提醒' }));
    await user.click(screen.getByRole('button', { name: '今天 20:00' }));
    await user.click(screen.getByRole('button', { name: '保存提醒' }));
    await user.click(form().getByRole('button', { name: '添加' }));

    const row = screen.getByText('买菜').closest('.notes-list-row') as HTMLElement;
    expect(within(row).getByText(/20:00/)).toBeInTheDocument();
    expect(storedTodos()[0].reminders).toHaveLength(1);
  });

  it('已有待办可以改提醒时间，改完只剩一条', async () => {
    const user = userEvent.setup();
    seedData({
      todos: [makeTodo({ id: 't1', title: '交作业', reminders: [reminderAt(Date.now() + 3600_000)] })],
    });
    renderPage(<TodoPage />);

    await user.click(screen.getByRole('button', { name: '修改 交作业 的提醒' }));
    // 编辑面板挂在那一行里，此时页面上只有这一个时间输入框
    fireEvent.change(screen.getByLabelText('提醒时间'), {
      target: { value: '2030-05-06T07:08' },
    });
    await user.click(screen.getByRole('button', { name: '保存提醒' }));

    const reminders = storedTodos()[0].reminders ?? [];
    expect(reminders).toHaveLength(1);
    expect(reminders[0].triggerAt).toBe(new Date(2030, 4, 6, 7, 8, 0, 0).getTime());
  });

  it('提醒可以单条删除', async () => {
    const user = userEvent.setup();
    seedData({
      todos: [makeTodo({ id: 't1', title: '交作业', reminders: [reminderAt(Date.now() + 3600_000)] })],
    });
    renderPage(<TodoPage />);

    await user.click(screen.getByRole('button', { name: '修改 交作业 的提醒' }));
    await user.click(screen.getByRole('button', { name: '删除这条提醒' }));

    expect(storedTodos()[0].reminders).toHaveLength(0);
    expect(screen.queryByRole('button', { name: '修改 交作业 的提醒' })).not.toBeInTheDocument();
  });

  it('勾掉待办后，关联的提醒一起消失', async () => {
    const user = userEvent.setup();
    seedData({
      todos: [makeTodo({ id: 't1', title: '交作业', reminders: [reminderAt(Date.now() + 3600_000)] })],
    });
    renderPage(<TodoPage />);

    expect(screen.getByRole('button', { name: '修改 交作业 的提醒' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '完成 交作业' }));
    expect(storedTodos()[0].reminders).toHaveLength(0);
  });

  it('已完成的待办不显示提醒入口', () => {
    seedData({
      todos: [
        makeTodo({
          id: 't1',
          title: '做完了',
          done: true,
          completedAt: '2026-12-04T10:00:00.000Z',
          reminders: [reminderAt(Date.now() + 3600_000)],
        }),
      ],
    });
    renderPage(<TodoPage />);
    fireEvent.click(screen.getByRole('button', { name: /已完成 1/ }));
    expect(screen.queryByRole('button', { name: '修改 做完了 的提醒' })).not.toBeInTheDocument();
  });
});

describe('P8 从通知点进来', () => {
  it('带 ?focus= 打开时高亮那一条，并给出操作条', () => {
    seedData({
      todos: [makeTodo({ id: 't1', title: '买菜', reminders: [reminderAt(Date.now() + 60_000)] })],
    });
    renderPage(<TodoPage />, '/todo?focus=t1');

    const bar = screen.getByRole('status', { name: '提醒操作' });
    expect(within(bar).getByText('「买菜」到点了')).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: '稍后 10 分钟' })).toBeInTheDocument();
    expect(within(bar).getByRole('button', { name: '知道了' })).toBeInTheDocument();

    const row = screen.getByText('买菜').closest('.notes-list-row') as HTMLElement;
    expect(row.style.backgroundColor).toBe('var(--notes-blue-bg)');
  });

  it('点「完成」就把这条标完成，提醒一起清掉', async () => {
    const user = userEvent.setup();
    seedData({
      todos: [makeTodo({ id: 't1', title: '买菜', reminders: [reminderAt(Date.now() + 60_000)] })],
    });
    renderPage(<TodoPage />, '/todo?focus=t1');

    await user.click(within(screen.getByRole('status', { name: '提醒操作' })).getByRole('button', { name: '完成' }));

    expect(storedTodos()[0].done).toBe(true);
    expect(storedTodos()[0].reminders).toHaveLength(0);
    expect(screen.queryByRole('status', { name: '提醒操作' })).not.toBeInTheDocument();
  });

  it('点「稍后 10 分钟」把提醒挂起 10 分钟', async () => {
    const user = userEvent.setup();
    seedData({
      todos: [makeTodo({ id: 't1', title: '买菜', reminders: [reminderAt(Date.now() + 60_000)] })],
    });
    renderPage(<TodoPage />, '/todo?focus=t1');

    await user.click(
      within(screen.getByRole('status', { name: '提醒操作' })).getByRole('button', { name: '稍后 10 分钟' }),
    );

    const r = storedTodos()[0].reminders?.[0];
    expect(r?.status).toBe('snoozed');
    expect(r?.snoozeUntil).toBeGreaterThan(Date.now() + 9 * 60_000);
  });
});
