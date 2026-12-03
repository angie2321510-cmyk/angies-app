import { migrateLegacyData } from '@/store/storage';

/**
 * 本地账号存储（没有后端，全部放 localStorage）
 * - angie-app:users   用户表 [{ id, username, password, createdAt }]
 * - angie-app:session 当前登录的 userId
 * 密码只存编码后的串，不存明文；编码是「固定盐 + base64」，仅用于避免一眼看到，
 * 不是真正的加密，谁拿到 localStorage 都能解开。
 */

export const USERS_KEY = 'angie-app:users';
export const SESSION_KEY = 'angie-app:session';

const PASSWORD_PREFIX = 'b64';
const PASSWORD_SALT = 'angie-app::local::';

export interface IUser {
  id: string;
  username: string;
  /** 形如 b64:xxxx */
  password: string;
  createdAt: string;
}

/** 成功带上 user，失败带上 error（项目没开 strict，用可选字段更省事） */
export interface AuthResult {
  ok: boolean;
  user?: IUser;
  error?: string;
}

export const AUTH_ERRORS = {
  duplicate: '这个用户名已经被注册了，换一个吧',
  badCredentials: '用户名或密码不正确',
  emptyStore: '本地存储不可用，无法保存账号',
} as const;

/* ---------- 基础工具 ---------- */

function getStore(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

/** 密码 → b64:xxx */
export function encodePassword(password: string): string {
  return `${PASSWORD_PREFIX}:${utf8ToBase64(PASSWORD_SALT + password)}`;
}

/** 用户名比对统一忽略大小写与首尾空格 */
export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

function createUserId(): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `u_${Date.now().toString(36)}${random}`;
}

function isUser(value: unknown): value is IUser {
  if (typeof value !== 'object' || value === null) return false;
  const user = value as Record<string, unknown>;
  return (
    typeof user.id === 'string' &&
    typeof user.username === 'string' &&
    typeof user.password === 'string' &&
    typeof user.createdAt === 'string'
  );
}

/* ---------- 用户表 ---------- */

export function listUsers(): IUser[] {
  const store = getStore();
  if (!store) return [];
  try {
    const raw = store.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isUser) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: IUser[]): boolean {
  const store = getStore();
  if (!store) return false;
  try {
    store.setItem(USERS_KEY, JSON.stringify(users));
    return true;
  } catch {
    return false;
  }
}

export function findUserByName(username: string): IUser | null {
  const key = normalizeUsername(username);
  return listUsers().find((user) => normalizeUsername(user.username) === key) ?? null;
}

export function findUserById(id: string): IUser | null {
  return listUsers().find((user) => user.id === id) ?? null;
}

/* ---------- 注册 / 登录 ---------- */

export function registerUser(username: string, password: string): AuthResult {
  const name = username.trim();
  const users = listUsers();

  if (users.some((user) => normalizeUsername(user.username) === normalizeUsername(name))) {
    return { ok: false, error: AUTH_ERRORS.duplicate };
  }

  const user: IUser = {
    id: createUserId(),
    username: name,
    password: encodePassword(password),
    createdAt: new Date().toISOString(),
  };

  if (!saveUsers([...users, user])) {
    return { ok: false, error: AUTH_ERRORS.emptyStore };
  }

  // 第一个用户：把加账号之前的旧存档整份迁移过来（旧键保留）
  if (users.length === 0) {
    migrateLegacyData(user.id);
  }

  return { ok: true, user };
}

export function verifyUser(username: string, password: string): IUser | null {
  const user = findUserByName(username);
  if (!user) return null;
  return user.password === encodePassword(password) ? user : null;
}

/* ---------- 登录态 ---------- */

export function getSessionUserId(): string | null {
  const store = getStore();
  if (!store) return null;
  try {
    const id = store.getItem(SESSION_KEY);
    return id && id.trim() ? id : null;
  } catch {
    return null;
  }
}

export function setSessionUserId(userId: string): void {
  const store = getStore();
  if (!store) return;
  try {
    store.setItem(SESSION_KEY, userId);
  } catch {
    /* 写不进去只影响下次打开还要再登一次 */
  }
}

export function clearSession(): void {
  const store = getStore();
  if (!store) return;
  try {
    store.removeItem(SESSION_KEY);
  } catch {
    /* 忽略 */
  }
}

/** 启动时用 session 找回当前用户；session 指向的用户已被删掉时返回 null */
export function currentUserFromSession(): IUser | null {
  const id = getSessionUserId();
  if (!id) return null;
  const user = findUserById(id);
  if (!user) {
    clearSession();
    return null;
  }
  return user;
}
