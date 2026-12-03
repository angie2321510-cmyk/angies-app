import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useLocation } from 'react-router-dom';
import HomePage from '@/pages/HomePage/HomePage';
import { TEST_USER, renderPage, seedData } from '@/test/render';
import { loadData } from '@/store/storage';
import type { ICourse, ILedgerEntry, INote, IStudyPlan, ITodo } from '@/lib/types';

const now = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const dayStr = (offset: number) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const TODAY = dayStr(0);
const MONTH_PREFIX = TODAY.slice(0, 7);
const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];
const weekday = ((now.getDay() + 6) % 7) + 1;

function Location() {
  const loc = useLocation();
  return <div data-testid="loc">{loc.pathname}</div>;
}

function todo(p: Partial<ITodo> & { id: string; title: string }): ITodo {
  return {
    category: '作业',
    dueDate: TODAY,
    done: false,
    createdAt: `${TODAY}T08:00:00.000Z`,
    completedAt: null,
    ...p,
  };
}

function statValue(label: string): string {
  return document.querySelector(`[data-stat="${label}"]`)?.textContent ?? '';
}

describe('P10 首页', () => {
  it('顶部显示当天日期和星期', () => {
    renderPage(<HomePage />);
    const [, m, d] = TODAY.split('-');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      `${Number(m)}月${Number(d)}日 星期${WEEKDAYS[weekday - 1]}`,
    );
  });

  it('四个摘要卡显示今天的真实数字', () => {
    seedData({
      todos: [
        todo({ id: 't1', title: '交统计作业', done: true }),
        todo({ id: 't2', title: '背单词' }),
      ],
      meals: [{ id: 'm1', name: '米饭', kcal: 300, grams: 200, slot: '午餐', date: TODAY, source: 'db' }],
      habits: [{ id: 'h1', name: '运动', checkins: [TODAY], createdAt: `${TODAY}T00:00:00.000Z` }],
      ledger: [
        { id: 'l1', type: '收入', amount: 300, category: '兼职', date: `${MONTH_PREFIX}-02`, note: '' },
        { id: 'l2', type: '支出', amount: 100, category: '吃饭', date: `${MONTH_PREFIX}-03`, note: '' },
      ] satisfies ILedgerEntry[],
    });
    renderPage(<HomePage />);

    expect(statValue('今日待办')).toContain('1 / 2');
    expect(statValue('今日热量')).toContain('300 / 1450');
    expect(statValue('今日打卡')).toContain('1 / 1');
    expect(statValue('本月结余')).toContain('¥200');
  });

  it('点摘要卡跳到对应模块', async () => {
    const user = userEvent.setup();
    renderPage(
      <>
        <HomePage />
        <Location />
      </>,
    );

    await user.click(screen.getByRole('button', { name: /今日热量/ }));
    expect(screen.getByTestId('loc')).toHaveTextContent('/diet');
  });

  it('今日计划把课程、学习计划、到期待办汇总在一起', () => {
    seedData({
      courses: [
        { id: 'c1', name: '概率论', weekday: weekday as ICourse['weekday'], period: 1, location: 'A101', color: 'pine' },
      ],
      studyPlans: [
        { id: 'p1', date: TODAY, content: '刷雅思阅读', minutes: 60, done: false, createdAt: `${TODAY}T07:00:00.000Z` },
      ] satisfies IStudyPlan[],
      todos: [todo({ id: 't1', title: '交统计作业' })],
    });
    renderPage(<HomePage />);

    const planArea = within(
      screen.getByText('今日计划').closest('section') as HTMLElement,
    );
    expect(planArea.getByText('概率论')).toBeInTheDocument();
    expect(planArea.getByText('刷雅思阅读')).toBeInTheDocument();
    expect(planArea.getByText('交统计作业')).toBeInTheDocument();
    expect(planArea.getByText(/第 1 节 · 08:00–08:45 · A101/)).toBeInTheDocument();
    expect(planArea.getByText('计划学习 60 分钟')).toBeInTheDocument();
  });

  it('逾期待办排在时间线最前面并标注天数', () => {
    seedData({
      todos: [
        todo({ id: 't1', title: '今天的事' }),
        todo({ id: 't2', title: '拖了两天的事', dueDate: dayStr(-2) }),
      ],
    });
    renderPage(<HomePage />);

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('拖了两天的事');
    expect(screen.getByText(/逾期 2 天/)).toBeInTheDocument();
  });

  it('今天没有任何安排时给出空状态', () => {
    renderPage(<HomePage />);
    expect(screen.getByText('今天没有安排')).toBeInTheDocument();
  });

  it('快速备忘回车后写进灵感记，并出现在最近备忘里', async () => {
    const user = userEvent.setup();
    renderPage(<HomePage />);

    const form = within(screen.getByRole('form', { name: '快速备忘' }));
    await user.type(form.getByLabelText('备忘内容'), '论文可以做多模态虚假信息检测');
    await user.keyboard('{Enter}');

    expect(screen.getByText('论文可以做多模态虚假信息检测')).toBeInTheDocument();
    expect(form.getByLabelText('备忘内容')).toHaveValue('');

    const saved = loadData(TEST_USER.id).data;
    expect(saved.notes).toHaveLength(1);
    expect(saved.notes[0].category).toBe('未分类');
  });

  it('最近备忘只显示最新的 3 条', () => {
    const notes: INote[] = ['一', '二', '三', '四'].map((t, i) => ({
      id: `n${i}`,
      content: `备忘${t}`,
      category: '未分类',
      createdAt: `2026-12-0${i + 1}T10:00:00.000Z`,
      updatedAt: null,
    }));
    seedData({ notes });
    renderPage(<HomePage />);

    expect(screen.getByText('备忘四')).toBeInTheDocument();
    expect(screen.queryByText('备忘一')).not.toBeInTheDocument();
  });

  it('本周收支按本周范围统计', () => {
    seedData({
      ledger: [
        { id: 'l1', type: '收入', amount: 300, category: '兼职', date: TODAY, note: '' },
        { id: 'l2', type: '支出', amount: 30, category: '吃饭', date: TODAY, note: '' },
      ],
    });
    renderPage(<HomePage />);
    expect(screen.getByText('300')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getByText('270')).toBeInTheDocument();
  });

  it('体重卡显示当前体重和距目标', () => {
    seedData({
      bodyRecords: [
        { id: 'b1', date: TODAY, weight: 111, waist: null, hip: null, thigh: null, arm: null },
      ],
    });
    renderPage(<HomePage />);
    expect(screen.getByText('111 斤')).toBeInTheDocument();
    expect(screen.getByText('还差 6 斤')).toBeInTheDocument();
  });
});
