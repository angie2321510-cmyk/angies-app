import { render, screen, within } from '@testing-library/react';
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
});
