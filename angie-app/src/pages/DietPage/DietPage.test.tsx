import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import DietPage from '@/pages/DietPage/DietPage';
import { TEST_USER, renderPage, seedData } from '@/test/render';
import { storageKeyFor } from '@/store/storage';
import type { IMeal } from '@/lib/types';

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

function intakeText(): string {
  return document.querySelector('[data-testid="intake"]')?.textContent ?? '';
}
function statusText(): string {
  return document.querySelector('[data-status]')?.textContent ?? '';
}
function meal(p: Partial<IMeal> & { id: string; name: string }): IMeal {
  return {
    kcal: 100,
    grams: null,
    slot: '午餐',
    date: TODAY,
    source: 'manual',
    ...p,
  };
}

describe('P7 饮食记录', () => {
  it('没有记录时显示 0 和空状态', () => {
    renderPage(<DietPage />);
    expect(intakeText()).toContain('0');
    expect(screen.getByText('今天还没有记录')).toBeInTheDocument();
    expect(statusText()).toContain('还能吃 1200 千卡');
  });

  it('从食物库选 200 克米饭，热量按每 100 克折算', async () => {
    const user = userEvent.setup();
    renderPage(<DietPage />);

    const form = within(screen.getByRole('form', { name: '添加饮食记录' }));
    await user.type(form.getByLabelText('搜索食物'), '米饭');
    await user.click(form.getByRole('button', { name: /^米饭/ }));

    const grams = form.getByLabelText('克数');
    await user.clear(grams);
    await user.type(grams, '200');
    expect(form.getByText(/约 232 千卡/)).toBeInTheDocument();

    await user.click(form.getByRole('button', { name: '加入' }));
    expect(intakeText()).toContain('232');
    expect(screen.getByText('200 克')).toBeInTheDocument();
  });

  it('手动填大卡可以直接记一条', async () => {
    const user = userEvent.setup();
    renderPage(<DietPage />);

    const form = within(screen.getByRole('form', { name: '添加饮食记录' }));
    await user.click(form.getByRole('button', { name: '手动填大卡' }));
    await user.type(form.getByLabelText('手动食物名'), '楼下炒饭');
    await user.type(form.getByLabelText('手动大卡'), '500');
    await user.click(form.getByRole('button', { name: '加入' }));

    expect(intakeText()).toContain('500');
    expect(screen.getByText('楼下炒饭')).toBeInTheDocument();
  });

  it('低于下限显示还能吃多少，区间内显示达标，超出显示超出多少', () => {
    const cases: Array<[number, string, string]> = [
      [1100, '还能吃 100 千卡', 'normal'],
      [1300, '在目标区间内', 'normal'],
      [1500, '已超出 50 千卡', 'over'],
    ];
    for (const [kcal, text, state] of cases) {
      seedData({ meals: [meal({ id: 'm1', name: '测试', kcal })] });
      const view = renderPage(<DietPage />);
      expect(statusText()).toBe(text);
      expect(document.querySelector('[data-status]')).toHaveAttribute('data-status', state);
      view.unmount();
    }
  });

  it('记录按餐次分组', async () => {
    const user = userEvent.setup();
    seedData({
      meals: [
        meal({ id: 'm1', name: '鸡蛋', kcal: 72, slot: '早餐' }),
        meal({ id: 'm2', name: '米饭', kcal: 232, slot: '午餐' }),
      ],
    });
    renderPage(<DietPage />);

    expect(screen.getByText('鸡蛋')).toBeInTheDocument();
    const breakfast = document.querySelector('[data-slot="早餐"]') as HTMLElement;
    expect(within(breakfast).getByText('鸡蛋')).toBeInTheDocument();

    const form = within(screen.getByRole('form', { name: '添加饮食记录' }));
    await user.click(form.getByRole('button', { name: '手动填大卡' }));
    await user.selectOptions(form.getByLabelText('餐次'), '加餐');
    await user.type(form.getByLabelText('手动食物名'), '酸奶');
    await user.type(form.getByLabelText('手动大卡'), '100');
    await user.click(form.getByRole('button', { name: '加入' }));

    const snack = document.querySelector('[data-slot="加餐"]') as HTMLElement;
    expect(within(snack).getByText('酸奶')).toBeInTheDocument();
  });

  it('修改克数后热量按比例重算，并同步到今日总量', async () => {
    const user = userEvent.setup();
    seedData({
      meals: [
        { id: 'm1', name: '米饭', kcal: 232, grams: 200, slot: '午餐', date: TODAY, source: 'db' },
      ],
    });
    renderPage(<DietPage />);
    expect(intakeText()).toContain('232');

    await user.click(screen.getByRole('button', { name: '修改 米饭 份量' }));
    const editor = within(screen.getByRole('group', { name: '修改份量' }));
    const input = editor.getByLabelText('新克数');
    await user.clear(input);
    await user.type(input, '100');
    await user.click(editor.getByRole('button', { name: '保存份量' }));

    expect(intakeText()).toContain('116');
    expect(screen.getByText('100 克')).toBeInTheDocument();
  });

  it('删除记录后今日总量同步', async () => {
    const user = userEvent.setup();
    seedData({ meals: [meal({ id: 'm1', name: '薯片', kcal: 548 })] });
    renderPage(<DietPage />);
    expect(intakeText()).toContain('548');

    await user.click(screen.getByRole('button', { name: '删除 薯片' }));
    expect(intakeText()).toContain('0');
    expect(screen.getByText('今天还没有记录')).toBeInTheDocument();
  });

  it('近 7 天卡片存在并标注上限', () => {
    renderPage(<DietPage />);
    expect(screen.getByText('近 7 天')).toBeInTheDocument();
    expect(screen.getByText('虚线为上限 1450')).toBeInTheDocument();
  });

  it('改每日目标后标题、状态和 7 天提示一起更新，并存进存档', async () => {
    const user = userEvent.setup();
    seedData({ meals: [meal({ id: 'm1', name: '午饭', kcal: 1300 })] });
    renderPage(<DietPage />);

    expect(screen.getByText('今日目标 1200–1450 千卡')).toBeInTheDocument();
    expect(statusText()).toBe('在目标区间内');

    const min = screen.getByLabelText('热量下限（千卡）');
    const max = screen.getByLabelText('热量上限（千卡）');
    await user.clear(min);
    await user.type(min, '1400');
    await user.clear(max);
    await user.type(max, '1600');
    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(screen.getByText('今日目标 1400–1600 千卡')).toBeInTheDocument();
    expect(statusText()).toBe('还能吃 100 千卡');
    expect(screen.getByText('虚线为上限 1600')).toBeInTheDocument();
    expect(screen.getByText('超过 1600 千卡的那天，柱子会变成暖色。')).toBeInTheDocument();

    const saved = JSON.parse(localStorage.getItem(storageKeyFor(TEST_USER.id)) ?? '{}');
    expect(saved.settings.kcalTarget).toEqual({ min: 1400, max: 1600 });
  });

  it('下限不小于上限时提示，且不写进存档', async () => {
    const user = userEvent.setup();
    renderPage(<DietPage />);

    const max = screen.getByLabelText('热量上限（千卡）');
    await user.clear(max);
    await user.type(max, '1000');
    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(screen.getByRole('alert')).toHaveTextContent('填 800–4000 之间，且下限要小于上限');
    expect(screen.getByText('今日目标 1200–1450 千卡')).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(storageKeyFor(TEST_USER.id)) ?? '{}');
    expect(saved.settings.kcalTarget).toBeUndefined();
  });
});
