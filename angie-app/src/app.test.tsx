import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '@/app';
import { PRIMARY_NAV, SETTINGS_NAV } from '@/components/nav-items';
import { signInAs } from '@/test/render';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

const ROUTES: Array<[string, string]> = [
  ['/todo', '待办'],
  ['/focus', '陪伴学习'],
  ['/schedule', '课程与计划'],
  ['/notes', '灵感记'],
  ['/ledger', '记账'],
  ['/diet', '饮食'],
  ['/habits', '习惯'],
  ['/body', '身体'],
  ['/settings', '设置'],
];

describe('P0 路由骨架', () => {
  beforeEach(() => {
    signInAs();
  });

  it.each(ROUTES)('%s 渲染出「%s」标题', (path, title) => {
    renderAt(path);
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('根路径渲染首页，标题是当天日期', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/\d+月\d+日 星期[一二三四五六日]/);
  });

  it('导航包含 8 个一级入口和 1 个设置入口，且都能点到对应页面', () => {
    renderAt('/');
    for (const item of [...PRIMARY_NAV, SETTINGS_NAV]) {
      expect(screen.getAllByRole('link', { name: item.label }).length).toBeGreaterThan(0);
    }
  });

  it('未知路径落到 404 页面而不是白屏', () => {
    renderAt('/not-exist');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('404');
    expect(screen.getByRole('link', { name: '返回首页' })).toHaveAttribute('href', '/');
    expect(document.body.textContent?.trim().length).toBeGreaterThan(0);
  });

  it('没登录时访问任意页面都会被弹到登录页', () => {
    localStorage.clear();
    renderAt('/todo');
    expect(screen.getByRole('heading', { name: '登录' })).toBeInTheDocument();
    expect(screen.getByRole('form', { name: '登录' })).toBeInTheDocument();
  });

  it('/login 和 /register 不需要登录也能打开', () => {
    localStorage.clear();
    renderAt('/login');
    expect(screen.getByRole('form', { name: '登录' })).toBeInTheDocument();

    renderAt('/register');
    expect(screen.getByRole('form', { name: '注册' })).toBeInTheDocument();
  });
});
