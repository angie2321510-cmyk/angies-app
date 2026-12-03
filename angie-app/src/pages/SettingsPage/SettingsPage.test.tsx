import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import SettingsPage from '@/pages/SettingsPage/SettingsPage';
import { TEST_USER, renderPage, seedData } from '@/test/render';
import { loadData, serialize } from '@/store/storage';
import { createEmptyData } from '@/store/mutations';
import type { INote } from '@/lib/types';

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => 'blob:mock');
  URL.revokeObjectURL = vi.fn();
});

function note(p: Partial<INote> & { id: string; content: string }): INote {
  return { category: '未分类', createdAt: 'x', updatedAt: null, ...p };
}

function jsonFile(content: string, name = 'angie-backup.json'): File {
  return new File([content], name, { type: 'application/json' });
}

async function importFile(file: File) {
  const user = userEvent.setup();
  await user.upload(screen.getByLabelText('选择备份文件'), file);
}

describe('P11 设置与备份', () => {
  it('显示数据存放说明与各模块条数', () => {
    seedData({
      todos: [
        {
          id: 't1',
          title: '作业',
          category: '作业',
          dueDate: null,
          done: false,
          createdAt: 'x',
          completedAt: null,
        },
      ],
      notes: [note({ id: 'n1', content: '想法' })],
    });
    renderPage(<SettingsPage />);
    expect(screen.getByText('待办')).toBeInTheDocument();
    expect(screen.getByText('数据存放')).toBeInTheDocument();
    expect(screen.getByText('本机浏览器')).toBeInTheDocument();
  });

  it('点导出会生成一个 angie-backup 开头的 json 文件', async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    seedData({});
    renderPage(<SettingsPage />);

    await user.click(screen.getByRole('button', { name: '导出备份' }));

    expect(clickSpy).toHaveBeenCalled();
    const anchor = clickSpy.mock.instances[0] as HTMLAnchorElement;
    expect(anchor.download).toMatch(/^angie-backup-\d{8}-\d{4}\.json$/);
    clickSpy.mockRestore();
  });

  it('导入非法 JSON 时报错，且不动现有数据', async () => {
    seedData({ notes: [note({ id: 'n1', content: '原来的想法' })] });
    renderPage(<SettingsPage />);

    await importFile(jsonFile('{ 这不是 json'));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('导入失败');
    });
    expect(screen.getByRole('alert')).toHaveTextContent('不是合法的 JSON');
    expect(loadData(TEST_USER.id).data.notes).toHaveLength(1);
    expect(screen.queryByText('用这个文件替换现有数据？')).not.toBeInTheDocument();
  });

  it('缺少 version 的存档被拒绝', async () => {
    seedData({});
    renderPage(<SettingsPage />);

    await importFile(jsonFile(JSON.stringify({ todos: [], notes: [] })));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('缺少 version');
    });
  });

  it('缺少模块数组的存档被拒绝', async () => {
    seedData({});
    renderPage(<SettingsPage />);

    await importFile(jsonFile(JSON.stringify({ version: 1, todos: [] })));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('缺少');
    });
  });

  it('合法备份先确认再覆盖，覆盖后本地存档变成文件内容', async () => {
    const user = userEvent.setup();
    seedData({ notes: [note({ id: 'n1', content: '原来的想法' })] });
    renderPage(<SettingsPage />);

    const incoming = {
      ...createEmptyData(),
      notes: [note({ id: 'n9', content: '备份里的想法' })],
      ledger: [
        {
          id: 'l9',
          type: '支出' as const,
          amount: 12,
          category: '吃饭' as const,
          date: '2026-12-01',
          note: '',
        },
      ],
    };
    await importFile(jsonFile(serialize(incoming)));

    await waitFor(() => {
      expect(screen.getByText('用这个文件替换现有数据？')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: '覆盖导入' }));

    await waitFor(() => {
      expect(loadData(TEST_USER.id).data.notes[0]?.content).toBe('备份里的想法');
    });
    expect(loadData(TEST_USER.id).data.ledger).toHaveLength(1);
  });

  it('取消导入时现有数据保持不变', async () => {
    const user = userEvent.setup();
    seedData({ notes: [note({ id: 'n1', content: '原来的想法' })] });
    renderPage(<SettingsPage />);

    const incoming = {
      ...createEmptyData(),
      notes: [note({ id: 'n9', content: '备份里的想法' })],
    };
    await importFile(jsonFile(serialize(incoming)));
    await waitFor(() => {
      expect(screen.getByText('用这个文件替换现有数据？')).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: '取消' }));

    expect(loadData(TEST_USER.id).data.notes[0]?.content).toBe('原来的想法');
  });
});
