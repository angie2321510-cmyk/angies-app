import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import SchedulePage from '@/pages/SchedulePage/SchedulePage';
import { renderPage, seedData } from '@/test/render';

const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const TODAY_LABEL = DAY_LABELS[(now.getDay() + 6) % 7];

function nextMonth() {
  const d = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

describe('P4 周课表', () => {
  it('点空白格添加课程后，格子里显示课程信息', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);

    await user.click(screen.getByRole('button', { name: `${TODAY_LABEL} 第 1 节 空白` }));
    await user.type(screen.getByLabelText('课程名'), '概率论');
    await user.type(screen.getByLabelText('地点（可不填）'), 'A201');
    await user.click(screen.getByRole('button', { name: /保存/ }));

    expect(
      screen.getByRole('button', { name: `${TODAY_LABEL} 第 1 节 概率论` }),
    ).toBeInTheDocument();
    expect(screen.getByText('A201')).toBeInTheDocument();
  });

  it('同一格再填会被替换，不会叠加成两门课', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);

    await user.click(screen.getByRole('button', { name: `${TODAY_LABEL} 第 1 节 空白` }));
    await user.type(screen.getByLabelText('课程名'), '高等数学');
    await user.click(screen.getByRole('button', { name: /保存/ }));

    await user.click(screen.getByRole('button', { name: `${TODAY_LABEL} 第 1 节 高等数学` }));
    await user.clear(screen.getByLabelText('课程名'));
    await user.type(screen.getByLabelText('课程名'), '线性代数');
    await user.click(screen.getByRole('button', { name: /保存/ }));

    expect(screen.queryByText('高等数学')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: `${TODAY_LABEL} 第 1 节 线性代数` }),
    ).toBeInTheDocument();
  });

  it('删除课程后格子回到空白', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);

    await user.click(screen.getByRole('button', { name: `${TODAY_LABEL} 第 2 节 空白` }));
    await user.type(screen.getByLabelText('课程名'), '社会学');
    await user.click(screen.getByRole('button', { name: /保存/ }));
    await user.click(screen.getByRole('button', { name: `${TODAY_LABEL} 第 2 节 社会学` }));
    await user.click(screen.getByRole('button', { name: '删除' }));

    expect(
      screen.getByRole('button', { name: `${TODAY_LABEL} 第 2 节 空白` }),
    ).toBeInTheDocument();
  });
});

describe('P4 学习计划', () => {
  it('切到学习计划后显示月历和当天列表', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);
    await user.click(screen.getByRole('button', { name: '学习计划' }));

    expect(screen.getByRole('button', { name: '上个月' })).toBeInTheDocument();
    expect(screen.getByText(`${now.getFullYear()} 年 ${now.getMonth() + 1} 月`)).toBeInTheDocument();
    expect(screen.getByText('这天还没有安排')).toBeInTheDocument();
  });

  it('能切换月份并回到本月', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);
    await user.click(screen.getByRole('button', { name: '学习计划' }));

    const next = nextMonth();
    await user.click(screen.getByRole('button', { name: '下个月' }));
    expect(screen.getByText(`${next.year} 年 ${next.month} 月`)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '回本月' }));
    expect(screen.getByText(`${now.getFullYear()} 年 ${now.getMonth() + 1} 月`)).toBeInTheDocument();
  });

  it('添加计划后列表出现，勾选完成，删除后消失', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);
    await user.click(screen.getByRole('button', { name: '学习计划' }));

    const form = within(screen.getByRole('form', { name: '添加学习计划' }));
    await user.type(form.getByLabelText('学习计划内容'), '复习雅思听力');
    await user.type(form.getByLabelText('预计时长'), '60');
    await user.click(form.getByRole('button', { name: /添加/ }));

    expect(screen.getByText('复习雅思听力')).toBeInTheDocument();
    expect(screen.getByText('1 小时')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '完成 复习雅思听力' }));
    expect(screen.getByRole('button', { name: '取消完成 复习雅思听力' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '删除计划 复习雅思听力' }));
    expect(screen.queryByText('复习雅思听力')).not.toBeInTheDocument();
  });

  it('切换日期后只显示该天的计划', async () => {
    const user = userEvent.setup();
    seedData({
      studyPlans: [
        {
          id: 'p1',
          date: '2026-12-20',
          content: '二十号的计划',
          minutes: null,
          done: false,
          createdAt: '2026-12-01T00:00:00.000Z',
        },
      ],
    });
    renderPage(<SchedulePage />);
    await user.click(screen.getByRole('button', { name: '学习计划' }));

    expect(screen.queryByText('二十号的计划')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '2026-12-20' }));
    expect(screen.getByText('二十号的计划')).toBeInTheDocument();
    expect(screen.getByText('2026-12-20 的安排 · 共 1 项')).toBeInTheDocument();
  });

  it('月历上今天有标记', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);
    await user.click(screen.getByRole('button', { name: '学习计划' }));

    const todayCell = screen.getByRole('button', { name: TODAY });
    expect(todayCell).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('P4 课程弹窗', () => {
  it('不填课程名时保存按钮不可用', async () => {
    const user = userEvent.setup();
    renderPage(<SchedulePage />);
    await user.click(screen.getByRole('button', { name: `${TODAY_LABEL} 第 3 节 空白` }));
    expect(screen.getByRole('button', { name: /保存/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByLabelText('课程名')).not.toBeInTheDocument();
  });
});
