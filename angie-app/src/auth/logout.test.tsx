import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '@/app';
import { SESSION_KEY } from '@/auth/auth-storage';
import { TEST_USER, seedData, signInAs } from '@/test/render';

describe('退出登录', () => {
  beforeEach(() => {
    signInAs();
  });

  it('设置页显示当前账号，退出要确认，确认后回到登录页', async () => {
    const user = userEvent.setup();
    seedData({
      notes: [
        {
          id: 'n1',
          content: '退出后不该丢的想法',
          category: '未分类',
          createdAt: '2026-12-03T01:00:00.000Z',
          updatedAt: null,
        },
      ],
    });

    render(
      <MemoryRouter initialEntries={['/settings']}>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByText(`当前登录：${TEST_USER.username}`)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '退出登录' }));
    expect(await screen.findByText('退出登录？')).toBeInTheDocument();

    // 取消不会退出
    await user.click(screen.getByRole('button', { name: '取消' }));
    expect(localStorage.getItem(SESSION_KEY)).toBe(TEST_USER.id);

    await user.click(screen.getByRole('button', { name: '退出登录' }));
    await user.click(await screen.findByRole('button', { name: '退出' }));

    await waitFor(() => {
      expect(screen.getByRole('form', { name: '登录' })).toBeInTheDocument();
    });
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('重新登录后原来的数据还在', async () => {
    const user = userEvent.setup();
    seedData({
      notes: [
        {
          id: 'n1',
          content: '退出后不该丢的想法',
          category: '未分类',
          createdAt: '2026-12-03T01:00:00.000Z',
          updatedAt: null,
        },
      ],
    });

    const first = render(
      <MemoryRouter initialEntries={['/settings']}>
        <App />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: '退出登录' }));
    await user.click(await screen.findByRole('button', { name: '退出' }));
    await screen.findByRole('form', { name: '登录' });

    first.unmount();

    render(
      <MemoryRouter initialEntries={['/login']}>
        <App />
      </MemoryRouter>,
    );

    await user.type(screen.getByLabelText('用户名'), TEST_USER.username);
    await user.type(screen.getByLabelText('密码'), '123456');
    await user.click(screen.getByRole('button', { name: '登录' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        /\d+月\d+日 星期[一二三四五六日]/,
      );
    });

    await waitFor(() => {
      expect(screen.getByText('退出后不该丢的想法')).toBeInTheDocument();
    });
  });
});
