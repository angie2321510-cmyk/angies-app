import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import AuthProvider from '@/auth/AuthProvider';
import AppDataProvider from '@/store/AppDataProvider';
import { SESSION_KEY, USERS_KEY, encodePassword } from '@/auth/auth-storage';
import type { IUser } from '@/auth/auth-storage';
import { storageKeyFor } from '@/store/storage';
import { createEmptyData } from '@/store/mutations';
import type { IAppData } from '@/lib/types';

/** 测试统一用这个账号；页面测试默认就是「已登录」状态 */
export const TEST_USER: IUser = {
  id: 'u-test',
  username: '测试用户',
  password: encodePassword('123456'),
  createdAt: '2026-12-01T00:00:00.000Z',
};

/** 写入用户表与登录态（幂等：已有内容就补上，不覆盖别的账号） */
export function signInAs(user: IUser = TEST_USER): IUser {
  const raw = localStorage.getItem(USERS_KEY);
  const existing = raw ? (JSON.parse(raw) as IUser[]) : [];
  if (!existing.some((item) => item.id === user.id)) {
    localStorage.setItem(USERS_KEY, JSON.stringify([...existing, user]));
  }
  localStorage.setItem(SESSION_KEY, user.id);
  return user;
}

/** 往某个用户的存档里预置数据，模拟「上次用过之后再次打开」 */
export function seedData(patch: Partial<IAppData>, userId: string = TEST_USER.id): IAppData {
  const data: IAppData = { ...createEmptyData(), ...patch };
  localStorage.setItem(storageKeyFor(userId), JSON.stringify(data));
  signInAs();
  return data;
}

export function renderPage(ui: ReactElement, path = '/') {
  signInAs();
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppDataProvider>{ui}</AppDataProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}
