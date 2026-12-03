import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import HabitsPage from '@/pages/HabitsPage/HabitsPage';
import { renderPage, seedData } from '@/test/render';
import type { IHabit } from '@/lib/types';

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const dayStr = (offset: number) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = dayStr(0);

function habit(p: Partial<IHabit> & { id: string; name: string }): IHabit {
  return { createdAt: '2026-12-01T00:00:00.000Z', checkins: [], ...p };
}

describe('P8 习惯打卡', () => {
  it('没有习惯时显示引导空状态', () => {
    renderPage(<HabitsPage />);
    expect(screen.getByText('还没有设置习惯')).toBeInTheDocument();
  });

  it('新建习惯后卡片出现，连续天数为 0', async () => {
    const user = userEvent.setup();
    renderPage(<HabitsPage />);

    const form = within(screen.getByRole('form', { name: '新建习惯' }));
    await user.type(form.getByLabelText('习惯名称'), '运动');
    await user.click(form.getByRole('button', { name: '添加' }));

    expect(screen.getByText('运动')).toBeInTheDocument();
    expect(screen.getByText('连续 0 天')).toBeInTheDocument();
    expect(form.getByLabelText('习惯名称')).toHaveValue('');
  });

  it('点打卡后变实心，连续天数变成 1，顶部计数增加', async () => {
    const user = userEvent.setup();
    seedData({ habits: [habit({ id: 'h1', name: '早睡' })] });
    renderPage(<HabitsPage />);

    expect(screen.getByText('今天已打卡 0 / 1')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '今天打卡 早睡' }));

    expect(screen.getByRole('button', { name: '取消打卡 早睡' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('连续 1 天')).toBeInTheDocument();
    expect(screen.getByText('今天已打卡 1 / 1')).toBeInTheDocument();
  });

  it('再点一次可以取消打卡', async () => {
    const user = userEvent.setup();
    seedData({ habits: [habit({ id: 'h1', name: '喝水', checkins: [TODAY] })] });
    renderPage(<HabitsPage />);

    await user.click(screen.getByRole('button', { name: '取消打卡 喝水' }));
    expect(screen.getByText('连续 0 天')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '今天打卡 喝水' })).toBeInTheDocument();
  });

  it('连续天数按往前连续的天计算，断一天就停', () => {
    seedData({
      habits: [
        habit({
          id: 'h1',
          name: '背单词',
          checkins: [dayStr(0), dayStr(-1), dayStr(-3)],
        }),
      ],
    });
    renderPage(<HabitsPage />);
    expect(screen.getByText('连续 2 天')).toBeInTheDocument();
  });

  it('今天没打卡但昨天连着打，连续天数从昨天算', () => {
    seedData({
      habits: [habit({ id: 'h1', name: '跑步', checkins: [dayStr(-1), dayStr(-2)] })],
    });
    renderPage(<HabitsPage />);
    expect(screen.getByText('连续 2 天')).toBeInTheDocument();
  });

  it('删除需要确认，确认后卡片消失', async () => {
    const user = userEvent.setup();
    seedData({ habits: [habit({ id: 'h1', name: '冥想', checkins: [TODAY] })] });
    renderPage(<HabitsPage />);

    await user.click(screen.getByRole('button', { name: '删除习惯 冥想' }));
    expect(screen.getByText('删除这个习惯？')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '删除' }));

    expect(screen.queryByText('冥想')).not.toBeInTheDocument();
    expect(screen.getByText('还没有设置习惯')).toBeInTheDocument();
  });

  it('最近 14 天打卡次数正确', () => {
    seedData({
      habits: [
        habit({ id: 'h1', name: '运动', checkins: [dayStr(0), dayStr(-2), dayStr(-20)] }),
      ],
    });
    renderPage(<HabitsPage />);
    expect(screen.getByText('最近 14 天打卡 2 次')).toBeInTheDocument();
  });
});
