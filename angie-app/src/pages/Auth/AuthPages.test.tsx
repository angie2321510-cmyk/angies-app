import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '@/app';
import { SESSION_KEY, listUsers, registerUser } from '@/auth/auth-storage';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('登录页', () => {
  it('空着提交会提示用户名和密码的规则', async () => {
    const user = userEvent.setup();
    renderAt('/login');

    await user.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByText('用户名至少 2 位')).toBeInTheDocument();
    expect(screen.getByText('密码至少 6 位')).toBeInTheDocument();
  });

  it('密码错误时不放行，提示用户名或密码不正确', async () => {
    const user = userEvent.setup();
    registerUser('Angie', '123456');
    renderAt('/login');

    await user.type(screen.getByLabelText('用户名'), 'Angie');
    await user.type(screen.getByLabelText('密码'), '654321');
    await user.click(screen.getByRole('button', { name: '登录' }));

    expect(await screen.findByText('用户名或密码不正确')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: /\d+月\d+日/ })).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('密码正确就进首页，并写下 session', async () => {
    const user = userEvent.setup();
    const created = registerUser('Angie', '123456');
    renderAt('/login');

    await user.type(screen.getByLabelText('用户名'), 'Angie');
    await user.type(screen.getByLabelText('密码'), '123456');
    await user.click(screen.getByRole('button', { name: '登录' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        /\d+月\d+日 星期[一二三四五六日]/,
      );
    });
    if (created.ok) expect(localStorage.getItem(SESSION_KEY)).toBe(created.user.id);
  });
});

describe('注册页', () => {
  it('两次密码不一致会被拦住', async () => {
    const user = userEvent.setup();
    renderAt('/register');

    await user.type(screen.getByLabelText('用户名'), 'Angie');
    await user.type(screen.getByLabelText('密码'), '123456');
    await user.type(screen.getByLabelText('再输一次密码'), '123457');
    await user.click(screen.getByRole('button', { name: '注册并进入' }));

    expect(await screen.findByText('两次输入的密码不一样')).toBeInTheDocument();
    expect(listUsers()).toHaveLength(0);
  });

  it('用户名重复会提示换一个', async () => {
    const user = userEvent.setup();
    registerUser('Angie', '123456');
    renderAt('/register');

    await user.type(screen.getByLabelText('用户名'), 'Angie');
    await user.type(screen.getByLabelText('密码'), 'abcdef');
    await user.type(screen.getByLabelText('再输一次密码'), 'abcdef');
    await user.click(screen.getByRole('button', { name: '注册并进入' }));

    expect(await screen.findByText('这个用户名已经被注册了，换一个吧')).toBeInTheDocument();
    expect(listUsers()).toHaveLength(1);
  });

  it('注册成功后直接进首页并自动登录', async () => {
    const user = userEvent.setup();
    renderAt('/register');

    await user.type(screen.getByLabelText('用户名'), 'Angie');
    await user.type(screen.getByLabelText('密码'), '123456');
    await user.type(screen.getByLabelText('再输一次密码'), '123456');
    await user.click(screen.getByRole('button', { name: '注册并进入' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
        /\d+月\d+日 星期[一二三四五六日]/,
      );
    });

    const users = listUsers();
    expect(users).toHaveLength(1);
    expect(users[0].username).toBe('Angie');
    expect(localStorage.getItem(SESSION_KEY)).toBe(users[0].id);
  });
});
