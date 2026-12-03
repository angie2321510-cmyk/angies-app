import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AuthContext } from '@/auth/auth-context';
import type { IAuthValue } from '@/auth/auth-context';
import {
  AUTH_ERRORS,
  clearSession,
  currentUserFromSession,
  registerUser,
  setSessionUserId,
  verifyUser,
} from '@/auth/auth-storage';
import type { AuthResult, IUser } from '@/auth/auth-storage';

interface AuthProviderProps {
  children: ReactNode;
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<IUser | null>(() => currentUserFromSession());

  const login = useCallback((username: string, password: string): AuthResult => {
    const found = verifyUser(username, password);
    if (!found) return { ok: false, error: AUTH_ERRORS.badCredentials };
    setSessionUserId(found.id);
    setUser(found);
    return { ok: true, user: found };
  }, []);

  const register = useCallback((username: string, password: string): AuthResult => {
    const result = registerUser(username, password);
    if (!result.ok) return result;
    // 注册完直接登录，少一步
    setSessionUserId(result.user.id);
    setUser(result.user);
    return result;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo<IAuthValue>(
    () => ({ user, login, register, logout }),
    [user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
