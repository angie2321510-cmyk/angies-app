import { createContext, useContext } from 'react';
import type { IAppData } from '@/lib/types';

export interface AppDataValue {
  data: IAppData;
  today: string;
  commit: (fn: (prev: IAppData) => IAppData) => void;
  /** 启动时本地存档读取失败 */
  recovered: boolean;
}

export const AppDataContext = createContext<AppDataValue | null>(null);

export function useAppData(): AppDataValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData 必须在 AppDataProvider 内使用');
  return ctx;
}
