import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import BodyPage from '@/pages/BodyPage/BodyPage';
import { TEST_USER, renderPage, seedData } from '@/test/render';
import { storageKeyFor } from '@/store/storage';
import type { IBodyRecord } from '@/lib/types';

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const dayStr = (offset: number) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = dayStr(0);

function rec(p: Partial<IBodyRecord> & { id: string; date: string; weight: number }): IBodyRecord {
  return { waist: null, hip: null, thigh: null, arm: null, ...p };
}

function form() {
  return within(screen.getByRole('form', { name: '记录体重' }));
}

function history() {
  return within(document.querySelector('[data-region="body-history"]') as HTMLElement);
}

function statValue(label: string): string {
  return document.querySelector(`[data-stat="${label}"]`)?.textContent ?? '';
}

describe('P9 身体记录', () => {
  it('没有记录时三个数字都是空占位', () => {
    renderPage(<BodyPage />);
    expect(statValue('当前体重')).toContain('—');
    expect(statValue('距目标')).toContain('—');
    expect(statValue('近 7 天变化')).toContain('记录不足 7 天');
    expect(screen.getByText('还没有记录')).toBeInTheDocument();
  });

  it('记录体重后当前体重和距目标立刻更新', async () => {
    const user = userEvent.setup();
    renderPage(<BodyPage />);

    await user.type(form().getByLabelText('体重（斤）'), '111.5');
    await user.click(form().getByRole('button', { name: '记下' }));

    expect(statValue('当前体重')).toContain('111.5 斤');
    expect(statValue('距目标')).toContain('还差 6.5 斤');
    expect(history().getByText('111.5 斤')).toBeInTheDocument();
  });

  it('围度选填，填了就显示在历史里', async () => {
    const user = userEvent.setup();
    renderPage(<BodyPage />);

    await user.type(form().getByLabelText('体重（斤）'), '110');
    await user.type(form().getByLabelText('腰围（厘米）'), '68');
    await user.type(form().getByLabelText('臀围（厘米）'), '92');
    await user.click(form().getByRole('button', { name: '记下' }));

    expect(history().getByText('腰 68 · 臀 92')).toBeInTheDocument();
  });

  it('同一天再记会先问是否覆盖，确认后不新增两条', async () => {
    const user = userEvent.setup();
    seedData({ bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 112 })] });
    renderPage(<BodyPage />);
    expect(history().getByText('112 斤')).toBeInTheDocument();

    await user.type(form().getByLabelText('体重（斤）'), '111');
    await user.click(form().getByRole('button', { name: '记下' }));

    expect(screen.getByText('这天已经记过了')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '覆盖' }));

    expect(history().queryByText('112 斤')).not.toBeInTheDocument();
    expect(statValue('当前体重')).toContain('111 斤');
    expect(screen.getByText('1 条')).toBeInTheDocument();
  });

  it('取消覆盖时原记录保持不变', async () => {
    const user = userEvent.setup();
    seedData({ bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 112 })] });
    renderPage(<BodyPage />);

    await user.type(form().getByLabelText('体重（斤）'), '111');
    await user.click(form().getByRole('button', { name: '记下' }));
    await user.click(screen.getByRole('button', { name: '取消' }));

    expect(history().getByText('112 斤')).toBeInTheDocument();
    expect(statValue('当前体重')).toContain('112 斤');
  });

  it('近 7 天变化按 7 天前的记录算差值', () => {
    seedData({
      bodyRecords: [
        rec({ id: 'b1', date: dayStr(-8), weight: 113 }),
        rec({ id: 'b2', date: dayStr(-2), weight: 111.5 }),
      ],
    });
    renderPage(<BodyPage />);
    expect(statValue('近 7 天变化')).toContain('-1.5 斤');
  });

  it('只有一条记录时图表提示至少两条', () => {
    seedData({ bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 111 })] });
    renderPage(<BodyPage />);
    expect(screen.getByText('至少记录两条才能看出趋势')).toBeInTheDocument();
  });

  it('两条以上记录时画出折线图', () => {
    seedData({
      bodyRecords: [
        rec({ id: 'b1', date: dayStr(-3), weight: 112 }),
        rec({ id: 'b2', date: TODAY, weight: 111 }),
      ],
    });
    renderPage(<BodyPage />);
    expect(screen.queryByText('至少记录两条才能看出趋势')).not.toBeInTheDocument();
    expect(screen.getByText('近 30 天体重')).toBeInTheDocument();
  });

  it('删除记录需要确认', async () => {
    const user = userEvent.setup();
    seedData({ bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 111 })] });
    renderPage(<BodyPage />);

    const [, month, day] = TODAY.split('-');
    await user.click(
      screen.getByRole('button', { name: `删除 ${Number(month)}月${Number(day)}日 的记录` }),
    );
    await user.click(screen.getByRole('button', { name: '删除' }));

    expect(screen.getByText('还没有记录')).toBeInTheDocument();
    expect(statValue('当前体重')).toContain('—');
  });

  it('体重为空时不能提交', async () => {
    const user = userEvent.setup();
    renderPage(<BodyPage />);
    expect(form().getByRole('button', { name: '记下' })).toBeDisabled();

    await user.type(form().getByLabelText('体重（斤）'), '0');
    expect(form().getByRole('button', { name: '记下' })).toBeDisabled();
  });

  it('默认目标是 105 斤，保存按钮在没改动时不可点', () => {
    seedData({ bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 111.5 })] });
    renderPage(<BodyPage />);

    expect(screen.getByText('目标 105 斤，只看趋势，不追单日波动')).toBeInTheDocument();
    expect(screen.getByLabelText('目标体重（斤）')).toHaveValue('105');
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled();
  });

  it('改目标体重后距目标、标题和图表提示一起更新，并存进存档', async () => {
    const user = userEvent.setup();
    seedData({ bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 111.5 })] });
    renderPage(<BodyPage />);
    expect(statValue('距目标')).toContain('还差 6.5 斤');

    const input = screen.getByLabelText('目标体重（斤）');
    await user.clear(input);
    await user.type(input, '108.5');
    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(statValue('距目标')).toContain('还差 3 斤');
    expect(screen.getByText('目标 108.5 斤，只看趋势，不追单日波动')).toBeInTheDocument();
    expect(screen.getByText('虚线为 108.5 斤目标')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '保存' })).toBeDisabled();

    const saved = JSON.parse(localStorage.getItem(storageKeyFor(TEST_USER.id)) ?? '{}');
    expect(saved.settings.targetWeight).toBe(108.5);
  });

  it('存档里已有的目标体重大于默认值时按存档算', () => {
    seedData({
      bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 111 })],
      settings: { targetWeight: 100 },
    });
    renderPage(<BodyPage />);

    expect(screen.getByText('目标 100 斤，只看趋势，不追单日波动')).toBeInTheDocument();
    expect(statValue('距目标')).toContain('还差 11 斤');
    expect(screen.getByLabelText('目标体重（斤）')).toHaveValue('100');
  });

  it('目标体重填了离谱的数字会提示，且不写进存档', async () => {
    const user = userEvent.setup();
    seedData({ bodyRecords: [rec({ id: 'b1', date: TODAY, weight: 111 })] });
    renderPage(<BodyPage />);

    const input = screen.getByLabelText('目标体重（斤）');
    await user.clear(input);
    await user.type(input, '5');
    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(screen.getByRole('alert')).toHaveTextContent('填 30–300 之间的数字');
    expect(statValue('距目标')).toContain('还差 6 斤');
    const saved = JSON.parse(localStorage.getItem(storageKeyFor(TEST_USER.id)) ?? '{}');
    expect(saved.settings.targetWeight).toBeUndefined();
  });

  it('目标体重填了非数字同样拦住', async () => {
    const user = userEvent.setup();
    renderPage(<BodyPage />);

    const input = screen.getByLabelText('目标体重（斤）');
    await user.clear(input);
    // 输入框会过滤掉字母，这里直接塞点号验证解析失败
    await user.type(input, '.');
    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(screen.getByRole('alert')).toHaveTextContent('填 30–300 之间的数字');
  });
});
