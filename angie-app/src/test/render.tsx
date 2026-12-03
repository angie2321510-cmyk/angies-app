import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import AppDataProvider from '@/store/AppDataProvider';
import { STORAGE_KEY } from '@/store/storage';
import { createEmptyData } from '@/store/mutations';
import type { IAppData } from '@/lib/types';

/** 往本地存档里预置数据，模拟「上次用过之后再次打开」 */
export function seedData(patch: Partial<IAppData>): IAppData {
  const data: IAppData = { ...createEmptyData(), ...patch };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}

export function renderPage(ui: ReactElement, path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppDataProvider>{ui}</AppDataProvider>
    </MemoryRouter>,
  );
}
