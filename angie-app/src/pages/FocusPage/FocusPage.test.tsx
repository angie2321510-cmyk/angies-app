import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import FocusPage from '@/pages/FocusPage/FocusPage';
import { TEST_USER, renderPage, seedData } from '@/test/render';
import { loadData } from '@/store/storage';
import type { IFocusTask } from '@/lib/types';

function task(p: Partial<IFocusTask> & { id: string; title: string }): IFocusTask {
  return {
    estimate: 3,
    done: false,
    createdAt: '2026-12-03T01:00:00.000Z',
    completedAt: null,
    ...p,
  };
}

async function tick(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('P10 陪伴学习 · 任务清单', () => {
  it('添加任务后显示标题与番茄进度', () => {
    renderPage(<FocusPage />);

    const form = screen.getByRole('form', { name: '新建学习任务' });
    fireEvent.change(screen.getByLabelText('任务名称'), { target: { value: '概率论第三章' } });
    fireEvent.change(screen.getByLabelText('预计番茄数'), { target: { value: '4' } });
    fireEvent.submit(form);

    expect(screen.getByText('概率论第三章')).toBeInTheDocument();
    expect(screen.getByText('番茄 0/4')).toBeInTheDocument();
    expect(screen.getByLabelText('任务名称')).toHaveValue('');
  });

  it('勾选完成后划线，取消完成恢复', () => {
    seedData({ focusTasks: [task({ id: 'f1', title: '写周报' })] });
    renderPage(<FocusPage />);

    fireEvent.click(screen.getByRole('button', { name: '完成 写周报' }));
    expect(screen.getByRole('button', { name: '取消完成 写周报' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: '取消完成 写周报' }));
    expect(screen.getByRole('button', { name: '完成 写周报' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('删除任务后从列表消失', () => {
    seedData({ focusTasks: [task({ id: 'f1', title: '背单词' })] });
    renderPage(<FocusPage />);

    fireEvent.click(screen.getByRole('button', { name: '删除任务 背单词' }));
    expect(screen.queryByText('背单词')).not.toBeInTheDocument();
    expect(screen.getByText('还没有学习任务')).toBeInTheDocument();
  });
});

describe('P10 陪伴学习 · 番茄计时', () => {
  it('默认 25:00，开始后倒计时，暂停后停住，继续后接着走', async () => {
    renderPage(<FocusPage />);
    expect(screen.getByTestId('focus-time')).toHaveTextContent('25:00');

    fireEvent.click(screen.getByRole('button', { name: '开始' }));
    await tick(3000);
    expect(screen.getByTestId('focus-time')).toHaveTextContent('24:57');

    fireEvent.click(screen.getByRole('button', { name: '暂停' }));
    await tick(5000);
    expect(screen.getByTestId('focus-time')).toHaveTextContent('24:57');

    fireEvent.click(screen.getByRole('button', { name: '继续' }));
    await tick(2000);
    expect(screen.getByTestId('focus-time')).toHaveTextContent('24:55');
  });

  it('中途提前结束不写入番茄记录', async () => {
    seedData({ settings: { focus: { focus: 1, short: 1, long: 1 } } });
    renderPage(<FocusPage />);

    fireEvent.click(screen.getByRole('button', { name: '开始' }));
    await tick(10_000);
    fireEvent.click(screen.getByRole('button', { name: '提前结束' }));

    expect(screen.getByTestId('focus-time')).toHaveTextContent('01:00');
    expect(loadData(TEST_USER.id).data.pomodoroRecords).toHaveLength(0);
    expect(screen.getByText('还一个都没完成，开始第一个吧。')).toBeInTheDocument();
  });

  it('完整走完一个番茄才记一条，并自动切到短休息', async () => {
    seedData({
      settings: { focus: { focus: 25, short: 5, long: 15 } },
      focusTasks: [task({ id: 'f1', title: '数学分析' })],
    });
    renderPage(<FocusPage />);

    // 选任务 + 把专注时长改成 1 分钟
    fireEvent.click(screen.getByRole('button', { name: '选择任务 数学分析' }));
    fireEvent.change(screen.getByLabelText('专注分钟'), { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: '应用时长' }));
    expect(screen.getByTestId('focus-time')).toHaveTextContent('01:00');

    fireEvent.click(screen.getByRole('button', { name: '开始' }));
    await tick(60_000);

    const saved = loadData(TEST_USER.id).data;
    expect(saved.pomodoroRecords).toHaveLength(1);
    expect(saved.pomodoroRecords[0].taskTitle).toBe('数学分析');
    expect(saved.pomodoroRecords[0].minutes).toBe(1);

    expect(screen.getByRole('img', { name: '短休息 剩余 05:00' })).toBeInTheDocument();
    expect(screen.getByTestId('focus-time')).toHaveTextContent('05:00');
    expect(screen.getByText(/番茄 1\/3/)).toBeInTheDocument();
  });

  it('每完成 4 个番茄进入长休息', async () => {
    seedData({ settings: { focus: { focus: 1, short: 1, long: 15 } } });
    renderPage(<FocusPage />);

    for (let i = 1; i <= 4; i += 1) {
      expect(screen.getByTestId('focus-time')).toHaveTextContent('01:00');
      fireEvent.click(screen.getByRole('button', { name: '开始' }));
      await tick(60_000);

      if (i < 4) {
        // 短休息，走完回到专注
        fireEvent.click(screen.getByRole('button', { name: '开始' }));
        await tick(60_000);
      }
    }

    expect(screen.getByRole('img', { name: '长休息 剩余 15:00' })).toBeInTheDocument();
    expect(screen.getByTestId('focus-time')).toHaveTextContent('15:00');
    expect(loadData(TEST_USER.id).data.pomodoroRecords).toHaveLength(4);
  });

  it('自定义时长会被记住，下次打开还是这个数', () => {
    const first = renderPage(<FocusPage />);
    fireEvent.change(screen.getByLabelText('专注分钟'), { target: { value: '40' } });
    fireEvent.change(screen.getByLabelText('长休息分钟'), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: '应用时长' }));
    expect(screen.getByTestId('focus-time')).toHaveTextContent('40:00');
    first.unmount();

    renderPage(<FocusPage />);
    expect(screen.getByLabelText('专注分钟')).toHaveValue('40');
    expect(screen.getByLabelText('长休息分钟')).toHaveValue('20');
    expect(screen.getByTestId('focus-time')).toHaveTextContent('40:00');
  });
});
