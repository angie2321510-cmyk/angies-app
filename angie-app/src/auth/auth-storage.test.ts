import { describe, expect, it } from 'vitest';
import {
  AUTH_ERRORS,
  SESSION_KEY,
  USERS_KEY,
  currentUserFromSession,
  encodePassword,
  getSessionUserId,
  listUsers,
  registerUser,
  verifyUser,
} from '@/auth/auth-storage';
import { LEGACY_STORAGE_KEY, loadData } from '@/store/storage';
import { createEmptyData } from '@/store/mutations';

describe('账号存储', () => {
  it('注册后写入用户表，密码不是明文', () => {
    const result = registerUser('Angie', '123456');
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const raw = localStorage.getItem(USERS_KEY) ?? '';
    expect(raw).toContain('Angie');
    expect(raw).not.toContain('"password":"123456"');
    expect(raw).toContain(encodePassword('123456'));

    const stored = listUsers();
    expect(stored).toHaveLength(1);
    expect(stored[0].username).toBe('Angie');
    expect(stored[0].password.startsWith('b64:')).toBe(true);
  });

  it('用户名不能重复，且忽略大小写', () => {
    registerUser('Angie', '123456');
    const again = registerUser('angie', 'abcdef');
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.error).toBe(AUTH_ERRORS.duplicate);
    expect(listUsers()).toHaveLength(1);
  });

  it('密码对才返回用户，密码错返回 null', () => {
    registerUser('Angie', '123456');
    expect(verifyUser('Angie', '123456')?.username).toBe('Angie');
    expect(verifyUser('Angie', '654321')).toBeNull();
    expect(verifyUser('nobody', '123456')).toBeNull();
  });

  it('session 能被读写与清除，重启后能凭 session 找回用户', () => {
    const created = registerUser('Angie', '123456');
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    localStorage.setItem(SESSION_KEY, created.user.id);
    expect(getSessionUserId()).toBe(created.user.id);
    expect(currentUserFromSession()?.username).toBe('Angie');

    localStorage.removeItem(SESSION_KEY);
    expect(currentUserFromSession()).toBeNull();
  });

  it('session 指向不存在的用户时自动清掉', () => {
    localStorage.setItem(SESSION_KEY, 'u-ghost');
    expect(currentUserFromSession()).toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('第一个注册的用户继承旧存档，第二个不会', () => {
    const legacy = createEmptyData();
    legacy.notes.push({
      id: 'n0',
      content: '加账号之前写的',
      category: '未分类',
      createdAt: '2026-12-03T01:00:00.000Z',
      updatedAt: null,
    });
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

    const first = registerUser('Angie', '123456');
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    expect(loadData(first.user.id).data.notes[0]?.content).toBe('加账号之前写的');
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).not.toBeNull();

    const second = registerUser('另一个', '123456');
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(loadData(second.user.id).data.notes).toHaveLength(0);
  });
});
