import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/auth/auth-context';
import { AppDataContext } from '@/store/app-data-context';
import type { AppDataValue } from '@/store/app-data-context';
import { loadData, saveData } from '@/store/storage';
import { todayStr } from '@/lib/date';
import type { IAppData } from '@/lib/types';

interface AppDataProviderProps {
  children: ReactNode;
}

export default function AppDataProvider({ children }: AppDataProviderProps) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  // userId 决定从哪个键读档；换账号时重新加载
  const [loaded, setLoaded] = useState(() =>
    userId ? loadData(userId) : { data: null, recovered: false },
  );
  const [data, setData] = useState<IAppData | null>(loaded.data);
  const [today, setToday] = useState<string>(todayStr);
  const notifiedRef = useRef(false);
  const loadedUserRef = useRef(userId);

  useEffect(() => {
    if (loadedUserRef.current === userId) return;
    loadedUserRef.current = userId;
    const result = userId ? loadData(userId) : { data: null, recovered: false };
    setLoaded(result);
    setData(result.data);
    notifiedRef.current = false;
  }, [userId]);

  const commit = (fn: (prev: IAppData) => IAppData) => {
    setData((prev) => (prev ? fn(prev) : prev));
  };

  useEffect(() => {
    if (!data || !userId) return;
    try {
      saveData(data, userId);
    } catch (error) {
      toast.error(String(error instanceof Error ? error.message : error));
    }
  }, [data, userId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = todayStr();
      setToday((prev) => (prev === now ? prev : now));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (loaded.recovered && !notifiedRef.current) {
      notifiedRef.current = true;
      toast.error('本地数据读取失败，已从空白存档开始');
    }
  }, [loaded.recovered]);

  const value = useMemo<AppDataValue | null>(
    () => (data ? { data, today, commit, recovered: loaded.recovered } : null),
    [data, today, loaded.recovered],
  );

  if (!value) return null;

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
