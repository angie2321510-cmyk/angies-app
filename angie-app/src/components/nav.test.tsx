import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '@/app';
import { signInAs } from '@/test/render';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

function activeLabels(): string[] {
  return screen
    .getAllByRole('link')
    .filter((el) => el.getAttribute('aria-current') === 'page')
    .map((el) => el.textContent?.trim() ?? '');
}

/** 读出侧栏「文件夹 → 页面」的结构 */
function sidebarStructure(): Record<string, string[]> {
  const nav = screen.getByRole('navigation', { name: '文件夹' });
  const out: Record<string, string[]> = {};
  nav.querySelectorAll('div').forEach((div) => {
    const title = div.querySelector('.notes-folder-group')?.textContent?.trim();
    if (!title) return;
    out[title] = [...div.querySelectorAll('a')].map((a) => a.textContent?.trim() ?? '');
  });
  return out;
}

const LABELS = ['首页', '待办', '陪伴学习', '课程与计划', '灵感记', '记账', '饮食', '习惯', '身体', '设置'];

describe('P2 导航', () => {
  beforeEach(() => {
    signInAs();
  });

  it('侧栏与窄屏导航都渲染出完整的 10 个入口', () => {
    renderAt('/');
    const navs = screen.getAllByRole('navigation');
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      expect(within(nav).getAllByRole('link').map((el) => el.textContent?.trim())).toEqual(LABELS);
    }
  });

  it('当前页对应的导航项有选中态，且只有它被选中', () => {
    renderAt('/ledger');
    expect(activeLabels()).toEqual(['记账', '记账']);
  });

  it('首页只在根路径下选中，子路径不会误选中', () => {
    renderAt('/todo');
    expect(activeLabels()).not.toContain('首页');
    expect(activeLabels()).toContain('待办');
  });

  it('课程与计划的子路径也能保持选中', () => {
    renderAt('/schedule');
    expect(activeLabels()).toContain('课程与计划');
  });

  it('默认四个文件夹，页面各就各位', () => {
    renderAt('/');
    expect(sidebarStructure()).toEqual({
      概览: ['首页'],
      学习: ['待办', '陪伴学习', '课程与计划', '灵感记'],
      生活: ['记账', '饮食', '习惯', '身体'],
      系统: ['设置'],
    });
  });

  it('可以新建文件夹并出现在侧栏里', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('button', { name: '整理文件夹' }));
    const dialog = within(screen.getByRole('dialog'));

    await user.type(dialog.getByLabelText('新文件夹名字'), '考前突击');
    await user.click(dialog.getByRole('button', { name: '添加' }));
    await user.click(dialog.getByRole('button', { name: '完成' }));

    expect(Object.keys(sidebarStructure())).toContain('考前突击');
    expect(Object.values(sidebarStructure()).flat()).toHaveLength(10);
  });

  it('可以把页面挪到别的文件夹', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('button', { name: '整理文件夹' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.selectOptions(dialog.getByLabelText('「灵感记」所在文件夹'), '系统');
    await user.click(dialog.getByRole('button', { name: '完成' }));

    const structure = sidebarStructure();
    expect(structure['学习']).not.toContain('灵感记');
    expect(structure['系统']).toEqual(['设置', '灵感记']);
  });

  it('删掉文件夹后，里面的页面回落到第一个文件夹，入口不丢', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('button', { name: '整理文件夹' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: '删除文件夹 系统' }));
    await user.click(dialog.getByRole('button', { name: '完成' }));

    const structure = sidebarStructure();
    expect(Object.keys(structure)).toEqual(['概览', '学习', '生活']);
    expect(structure['概览']).toEqual(['首页', '设置']);
    expect(Object.values(structure).flat()).toHaveLength(10);
  });

  it('文件夹重名会被拦住', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('button', { name: '整理文件夹' }));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText('新文件夹名字'), '学习');
    await user.click(dialog.getByRole('button', { name: '添加' }));

    expect(dialog.getByRole('alert')).toHaveTextContent('已经有同名文件夹了');
  });
});
