import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import TodoPage from '@/pages/TodoPage/TodoPage';
import { renderPage, seedData } from '@/test/render';
import type { ITodo } from '@/lib/types';

const TODAY = new Date();
const pad = (n: number) => String(n).padStart(2, '0');
const d = (offset: number) => {
  const t = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + offset);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};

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

function form() {
  return within(screen.getByRole('form', { name: '新建待办' }));
}

describe('P3 待办页面', () => {
  it('没有数据时显示引导空状态，不出现假数据', () => {
    renderPage(<TodoPage />);
    expect(screen.getByText('还没有任何待办')).toBeInTheDocument();
  });

  it('添加任务后立刻出现在列表里，并带上类别与截止信息', async () => {
    const user = userEvent.setup();
    renderPage(<TodoPage />);

    await user.type(form().getByLabelText('待办标题'), '交统计学作业');
    fireEvent.change(form().getByLabelText('截止日期'), { target: { value: d(1) } });
    await user.click(form().getByRole('button', { name: '作业' }));
    await user.click(form().getByRole('button', { name: '添加' }));

    expect(screen.getByText('交统计学作业')).toBeInTheDocument();
    expect(screen.getByText('明天')).toBeInTheDocument();
    const row = screen.getByText('交统计学作业').closest('.notes-list-row') as HTMLElement;
    expect(within(row).getByText('作业')).toBeInTheDocument();
    expect(form().getByLabelText('待办标题')).toHaveValue('');
  });

  it('逾期任务显示逾期天数', () => {
    seedData({
      todos: [makeTodo({ id: 't1', title: '拖了两天的作业', dueDate: d(-2) })],
    });
    renderPage(<TodoPage />);
    expect(screen.getByText('逾期 2 天')).toBeInTheDocument();
    expect(screen.getByText('逾期')).toBeInTheDocument();
  });

  it('勾选后进入已完成页签，未完成数量减少', async () => {
    const user = userEvent.setup();
    seedData({ todos: [makeTodo({ id: 't1', title: '背单词' })] });
    renderPage(<TodoPage />);

    expect(screen.getByRole('button', { name: /未完成 1/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '完成 背单词' }));

    expect(screen.getByRole('button', { name: /已完成 1/ })).toBeInTheDocument();
    expect(screen.queryByText('背单词')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /已完成 1/ }));
    expect(screen.getByText('背单词')).toBeInTheDocument();
  });

  it('已完成的任务可以取消完成，回到未完成', async () => {
    const user = userEvent.setup();
    seedData({
      todos: [
        makeTodo({
          id: 't1',
          title: '交实验报告',
          done: true,
          completedAt: '2026-12-02T10:00:00.000Z',
        }),
      ],
    });
    renderPage(<TodoPage />);
    await user.click(screen.getByRole('button', { name: /已完成 1/ }));
    await user.click(screen.getByRole('button', { name: '取消完成 交实验报告' }));
    expect(screen.getByRole('button', { name: /未完成 1/ })).toBeInTheDocument();
  });

  it('按类别筛选只显示该类任务', async () => {
    const user = userEvent.setup();
    seedData({
      todos: [
        makeTodo({ id: 't1', title: '雅思听力', category: '雅思' }),
        makeTodo({ id: 't2', title: '投简历', category: '实习投递' }),
      ],
    });
    renderPage(<TodoPage />);

    await user.click(
      within(screen.getByRole('group', { name: '按类别筛选' })).getByRole('button', { name: '雅思' }),
    );
    expect(screen.getByText('雅思听力')).toBeInTheDocument();
    expect(screen.queryByText('投简历')).not.toBeInTheDocument();
  });

  it('编辑截止日期后任务移动到新分组', async () => {
    const user = userEvent.setup();
    seedData({ todos: [makeTodo({ id: 't1', title: '写论文', dueDate: d(0) })] });
    renderPage(<TodoPage />);

    await user.click(screen.getByRole('button', { name: '编辑 写论文' }));
    fireEvent.change(screen.getByLabelText('编辑截止日期'), { target: { value: d(20) } });
    await user.click(screen.getByRole('button', { name: '保存' }));

    expect(screen.getByText('以后')).toBeInTheDocument();
    expect(screen.getByText('写论文')).toBeInTheDocument();
  });

  it('删除需要确认，确认后从列表消失', async () => {
    const user = userEvent.setup();
    seedData({ todos: [makeTodo({ id: 't1', title: '要删掉的事' })] });
    renderPage(<TodoPage />);

    await user.click(screen.getByRole('button', { name: '删除 要删掉的事' }));
    expect(screen.getByText('删除这条待办？')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '删除' }));

    expect(screen.queryByText('要删掉的事')).not.toBeInTheDocument();
    expect(screen.getByText('还没有任何待办')).toBeInTheDocument();
  });

  it('没有截止日期的任务归入「以后」', () => {
    seedData({ todos: [makeTodo({ id: 't1', title: '随便看看', dueDate: null })] });
    renderPage(<TodoPage />);
    expect(screen.getByText('以后')).toBeInTheDocument();
    expect(screen.getByText('无截止')).toBeInTheDocument();
  });

  it('新增分类后可以拿它建任务，并出现在筛选里', async () => {
    const user = userEvent.setup();
    renderPage(<TodoPage />);

    const manager = within(screen.getByRole('form', { name: '新增分类（待办分类）' }));
    await user.type(manager.getByLabelText('新分类名字（待办分类）'), '健身');
    await user.click(manager.getByRole('button', { name: '添加' }));

    expect(
      within(screen.getByRole('group', { name: '按类别筛选' })).getByRole('button', { name: '健身' }),
    ).toBeInTheDocument();

    await user.type(form().getByLabelText('待办标题'), '练腿');
    await user.click(form().getByRole('button', { name: '健身' }));
    await user.click(form().getByRole('button', { name: '添加' }));

    const row = screen.getByText('练腿').closest('.notes-list-row') as HTMLElement;
    expect(within(row).getByText('健身')).toBeInTheDocument();
  });

  it('分类改名后，原来的待办跟着改', async () => {
    const user = userEvent.setup();
    seedData({ todos: [makeTodo({ id: 't1', title: '交作业', category: '作业' })] });
    renderPage(<TodoPage />);

    await user.click(screen.getByRole('button', { name: '重命名分类 作业' }));
    const input = screen.getByLabelText('改名 作业');
    await user.clear(input);
    await user.type(input, '课业');
    await user.click(screen.getByRole('button', { name: '保存改名 作业' }));

    const row = screen.getByText('交作业').closest('.notes-list-row') as HTMLElement;
    expect(within(row).getByText('课业')).toBeInTheDocument();
  });

  it('删掉分类后，原来的待办归到「其他」', async () => {
    const user = userEvent.setup();
    seedData({ todos: [makeTodo({ id: 't1', title: '投简历', category: '实习投递' })] });
    renderPage(<TodoPage />);

    await user.click(screen.getByRole('button', { name: '删除分类 实习投递' }));

    const row = screen.getByText('投简历').closest('.notes-list-row') as HTMLElement;
    expect(within(row).getByText('其他')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '删除分类 实习投递' })).not.toBeInTheDocument();
  });
});
