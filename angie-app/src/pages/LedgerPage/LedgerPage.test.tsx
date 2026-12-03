import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import LedgerPage from '@/pages/LedgerPage/LedgerPage';
import { renderPage, seedData } from '@/test/render';
import type { ILedgerEntry } from '@/lib/types';

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const thisMonth = (day: string) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${day}`;
const lastMonthDate = (() => {
  const d = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-15`;
})();

function stat(label: string): string {
  return document.querySelector(`[data-stat="${label}"]`)?.textContent ?? '';
}

function entry(p: Partial<ILedgerEntry> & { id: string }): ILedgerEntry {
  return {
    type: '支出',
    amount: 10,
    category: '吃饭',
    note: '',
    date: TODAY,
    ...p,
  };
}

describe('P6 记账', () => {
  it('没有记录时显示空状态，统计都是 0', () => {
    renderPage(<LedgerPage />);
    expect(screen.getByText('这个范围内还没有记录')).toBeInTheDocument();
    expect(stat('支出')).toContain('0');
    expect(stat('收入')).toContain('0');
  });

  it('记一笔支出后汇总、明细、结余同步更新', async () => {
    const user = userEvent.setup();
    renderPage(<LedgerPage />);

    const form = within(screen.getByRole('form', { name: '记一笔' }));
    await user.type(form.getByLabelText('金额'), '30');
    await user.type(form.getByLabelText('备注'), '食堂午饭');
    await user.click(form.getByRole('button', { name: '记一笔' }));

    expect(stat('支出')).toContain('30');
    expect(stat('结余')).toContain('-30');
    expect(screen.getByText('食堂午饭')).toBeInTheDocument();
    expect(screen.getByText(TODAY)).toBeInTheDocument();
  });

  it('记一笔收入会加到收入并影响结余', async () => {
    const user = userEvent.setup();
    renderPage(<LedgerPage />);

    const form = within(screen.getByRole('form', { name: '记一笔' }));
    await user.click(form.getByRole('button', { name: '收入' }));
    await user.click(form.getByRole('button', { name: '兼职' }));
    await user.type(form.getByLabelText('金额'), '200');
    await user.click(form.getByRole('button', { name: '记一笔' }));

    expect(stat('收入')).toContain('200');
    expect(stat('结余')).toContain('+200');
  });

  it('当天小计等于当天各笔之和', () => {
    seedData({
      ledger: [
        entry({ id: 'e1', amount: 30, date: thisMonth('02'), note: '早饭' }),
        entry({ id: 'e2', amount: 20, date: thisMonth('02'), note: '地铁', category: '交通' }),
        entry({ id: 'e3', type: '收入', amount: 100, category: '兼职', date: thisMonth('02') }),
      ],
    });
    renderPage(<LedgerPage />);
    expect(screen.getByText('收 +100 · 支 -50')).toBeInTheDocument();
  });

  it('切到上月只显示上月记录', async () => {
    const user = userEvent.setup();
    seedData({
      ledger: [
        entry({ id: 'e1', amount: 30, date: TODAY, note: '本月支出' }),
        entry({ id: 'e2', amount: 99, date: lastMonthDate, note: '上月支出' }),
      ],
    });
    renderPage(<LedgerPage />);
    expect(screen.getByText('本月支出')).toBeInTheDocument();
    expect(screen.queryByText('上月支出')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '上月' }));
    expect(screen.getByText('上月支出')).toBeInTheDocument();
    expect(screen.queryByText('本月支出')).not.toBeInTheDocument();
    expect(stat('支出')).toContain('99');
  });

  it('支出构成条形的金额之和等于本月支出合计', () => {
    seedData({
      ledger: [
        entry({ id: 'e1', amount: 60, category: '吃饭' }),
        entry({ id: 'e2', amount: 40, category: '交通' }),
      ],
    });
    renderPage(<LedgerPage />);
    const bars = screen.getByText('支出构成').closest('section') as HTMLElement;
    expect(within(bars).getByText(/60/)).toBeInTheDocument();
    expect(within(bars).getByText(/40/)).toBeInTheDocument();
    expect(stat('支出')).toContain('100');
  });

  it('编辑金额后汇总同步变化', async () => {
    const user = userEvent.setup();
    seedData({ ledger: [entry({ id: 'e1', amount: 30, note: '午饭' })] });
    renderPage(<LedgerPage />);
    expect(stat('支出')).toContain('30');

    await user.click(screen.getByRole('button', { name: '编辑账目 午饭' }));
    const editor = within(screen.getByRole('group', { name: '编辑账目' }));
    const amount = editor.getByLabelText('编辑金额');
    await user.clear(amount);
    await user.type(amount, '55');
    await user.click(editor.getByRole('button', { name: '保存账目' }));

    expect(stat('支出')).toContain('55');
  });

  it('删除需要确认，确认后汇总同步', async () => {
    const user = userEvent.setup();
    seedData({ ledger: [entry({ id: 'e1', amount: 30, note: '串串' })] });
    renderPage(<LedgerPage />);

    await user.click(screen.getByRole('button', { name: '删除账目 串串' }));
    expect(screen.getByText('删除这笔记录？')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '删除' }));

    expect(screen.queryByText('串串')).not.toBeInTheDocument();
    expect(stat('支出')).toContain('0');
  });

  it('金额为 0 时不能提交', async () => {
    const user = userEvent.setup();
    renderPage(<LedgerPage />);
    const form = within(screen.getByRole('form', { name: '记一笔' }));
    await user.type(form.getByLabelText('金额'), '0');
    expect(form.getByRole('button', { name: '记一笔' })).toBeDisabled();
  });

  it('金额输入会自动剔除非数字字符', async () => {
    renderPage(<LedgerPage />);
    const form = within(screen.getByRole('form', { name: '记一笔' }));
    const amount = form.getByLabelText('金额');
    fireEvent.change(amount, { target: { value: 'abc' } });
    expect(amount).toHaveValue('');
    expect(form.getByRole('button', { name: '记一笔' })).toBeDisabled();
  });
});
