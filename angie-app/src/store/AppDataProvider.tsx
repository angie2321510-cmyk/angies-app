import { useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { AppDataContext } from '@/store/app-data-context';
import type { AppDataValue } from '@/store/app-data-context';
import { loadData, saveData } from '@/store/storage';
import { todayStr } from '@/lib/date';
import type { IAppData } from '@/lib/types';

interface AppDataProviderProps {
  children: ReactNode;
}

export default function AppDataProvider({ children }: AppDataProviderProps) {
  const [loaded] = useState(() => loadData());
  const [data, setData] = useState<IAppData>(loaded.data);
  const [today, setToday] = useState<string>(todayStr);
  const notifiedRef = useRef(false);

  const commit = (fn: (prev: IAppData) => IAppData) => {
    setData((prev) => fn(prev));
  };

  useEffect(() => {
    try {
      saveData(data);
    } catch (error) {
      toast.error(String(error instanceof Error ? error.message : error));
    }
  }, [data]);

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

  const value: AppDataValue = { data, today, commit, recovered: loaded.recovered };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
