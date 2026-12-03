import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import NotesPage from '@/pages/NotesPage/NotesPage';
import { renderPage, seedData } from '@/test/render';
import type { INote } from '@/lib/types';

function note(p: Partial<INote> & { id: string; content: string }): INote {
  return {
    category: '论文 idea',
    createdAt: new Date().toISOString(),
    updatedAt: null,
    ...p,
  };
}

describe('P5 灵感记', () => {
  it('没有记录时显示引导空状态', () => {
    renderPage(<NotesPage />);
    expect(screen.getByText('还没有记下任何想法')).toBeInTheDocument();
  });

  it('新建记录后出现在列表并带类别标签', async () => {
    const user = userEvent.setup();
    renderPage(<NotesPage />);

    const form = within(screen.getByRole('form', { name: '新建灵感' }));
    await user.click(form.getByRole('button', { name: '自媒体选题' }));
    await user.type(form.getByLabelText('灵感内容'), '做一个只属于自己的 APP');
    await user.click(form.getByRole('button', { name: '保存' }));

    expect(screen.getByText('做一个只属于自己的 APP')).toBeInTheDocument();
    const card = screen.getByText('做一个只属于自己的 APP').closest('article');
    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByText('自媒体选题')).toBeInTheDocument();
    expect(form.getByLabelText('灵感内容')).toHaveValue('');
  });

  it('搜索只保留包含关键词的记录', async () => {
    const user = userEvent.setup();
    seedData({
      notes: [
        note({ id: 'n1', content: '多模态虚假信息检测的改进点' }),
        note({ id: 'n2', content: '拍一期校园自习室 vlog' }),
      ],
    });
    renderPage(<NotesPage />);

    await user.type(screen.getByLabelText('搜索灵感'), '虚假信息');
    expect(screen.getByText('多模态虚假信息检测的改进点')).toBeInTheDocument();
    expect(screen.queryByText('拍一期校园自习室 vlog')).not.toBeInTheDocument();
  });

  it('按类别筛选只显示该类', async () => {
    const user = userEvent.setup();
    seedData({
      notes: [
        note({ id: 'n1', content: '论文的第三个实验' }),
        note({ id: 'n2', content: '短视频脚本开头', category: '自媒体选题' }),
      ],
    });
    renderPage(<NotesPage />);

    await user.click(
      within(screen.getByRole('group', { name: '按类别筛选灵感' })).getByRole('button', {
        name: '自媒体选题',
      }),
    );
    expect(screen.getByText('短视频脚本开头')).toBeInTheDocument();
    expect(screen.queryByText('论文的第三个实验')).not.toBeInTheDocument();
  });

  it('编辑内容后卡片更新', async () => {
    const user = userEvent.setup();
    seedData({ notes: [note({ id: 'n1', content: '旧的想法' })] });
    renderPage(<NotesPage />);

    await user.click(screen.getByRole('button', { name: /编辑灵感/ }));
    const editorBox = within(screen.getByRole('group', { name: '编辑灵感中' }));
    const editor = screen.getByLabelText('编辑灵感内容');
    await user.clear(editor);
    await user.type(editor, '新的想法');
    await user.click(editorBox.getByRole('button', { name: '保存' }));

    expect(screen.getByText('新的想法')).toBeInTheDocument();
    expect(screen.queryByText('旧的想法')).not.toBeInTheDocument();
  });

  it('删除需要确认，确认后卡片消失', async () => {
    const user = userEvent.setup();
    seedData({ notes: [note({ id: 'n1', content: '待删除的笔记' })] });
    renderPage(<NotesPage />);

    await user.click(screen.getByRole('button', { name: /删除灵感/ }));
    expect(screen.getByText('删除这条灵感？')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '删除' }));

    expect(screen.queryByText('待删除的笔记')).not.toBeInTheDocument();
    expect(screen.getByText('还没有记下任何想法')).toBeInTheDocument();
  });
});
