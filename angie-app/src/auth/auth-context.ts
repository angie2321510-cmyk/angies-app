import { createContext, useContext } from 'react';
import type { AuthResult, IUser } from '@/auth/auth-storage';

export interface IAuthValue {
  user: IUser | null;
  login: (username: string, password: string) => AuthResult;
  register: (username: string, password: string) => AuthResult;
  logout: () => void;
}

export const AuthContext = createContext<IAuthValue | null>(null);

export function useAuth(): IAuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth 必须在 AuthProvider 内使用');
  return value;
}
