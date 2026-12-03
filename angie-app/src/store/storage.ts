import { createEmptyData } from '@/store/mutations';
import type { IAppData } from '@/lib/types';

/**
 * EXPORTS: STORAGE_KEY, loadData, saveData, serialize, parseImport,
 * backupFileName, downloadBackup
 */

export const STORAGE_KEY = 'angie-app:v1';

const ARRAY_FIELDS = [
  'todos',
  'courses',
  'studyPlans',
  'notes',
  'ledger',
  'meals',
  'habits',
  'bodyRecords',
] as const;

type ArrayField = (typeof ARRAY_FIELDS)[number];

const REQUIRED_FIELDS: Record<ArrayField, string[]> = {
  todos: ['id', 'title', 'category', 'done'],
  courses: ['id', 'weekday', 'period', 'name'],
  studyPlans: ['id', 'date', 'content'],
  notes: ['id', 'content', 'category'],
  ledger: ['id', 'type', 'amount', 'category', 'date'],
  meals: ['id', 'name', 'kcal', 'slot', 'date'],
  habits: ['id', 'name', 'checkins'],
  bodyRecords: ['id', 'date', 'weight'],
};

export interface LoadResult {
  data: IAppData;
  /** 读取失败并回退为空存档时为 true */
  recovered: boolean;
}

function getStore(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function loadData(): LoadResult {
  const store = getStore();
  if (!store) return { data: createEmptyData(), recovered: false };

  let raw: string | null = null;
  try {
    raw = store.getItem(STORAGE_KEY);
  } catch {
    return { data: createEmptyData(), recovered: true };
  }
  if (!raw) return { data: createEmptyData(), recovered: false };

  try {
    const parsed = JSON.parse(raw) as Partial<IAppData>;
    const empty = createEmptyData();
    const data: IAppData = {
      ...empty,
      ...parsed,
      version: 1,
      settings: (parsed.settings as Record<string, unknown>) ?? {},
    };
    const record = data as unknown as Record<string, unknown>;
    for (const field of ARRAY_FIELDS) {
      if (!Array.isArray(record[field])) {
        record[field] = [];
      }
    }
    return { data, recovered: false };
  } catch {
    return { data: createEmptyData(), recovered: true };
  }
}

export function saveData(data: IAppData): void {
  const store = getStore();
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    throw new Error(`本地保存失败：${String(error)}`);
  }
}

export function serialize(data: IAppData): string {
  return JSON.stringify(data, null, 2);
}

/** 校验导入内容，失败抛错并说明原因，成功返回完整存档 */
export function parseImport(text: string): IAppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('文件不是合法的 JSON');
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('文件结构不正确：顶层不是对象');
  }
  const obj = parsed as Record<string, unknown>;
  if (typeof obj.version !== 'number') {
    throw new Error('文件结构不正确：缺少 version 字段');
  }
  for (const field of ARRAY_FIELDS) {
    if (!Array.isArray(obj[field])) {
      throw new Error(`文件结构不正确：缺少 ${field} 列表`);
    }
    const first = (obj[field] as unknown[])[0];
    if (first === undefined) continue;
    if (typeof first !== 'object' || first === null) {
      throw new Error(`文件结构不正确：${field} 的记录格式不对`);
    }
    for (const key of REQUIRED_FIELDS[field]) {
      if (!(key in (first as Record<string, unknown>))) {
        throw new Error(`文件结构不正确：${field} 的记录缺少 ${key}`);
      }
    }
  }
  const empty = createEmptyData();
  const data: IAppData = {
    ...empty,
    ...(obj as Partial<IAppData>),
    version: 1,
    settings: (obj.settings as Record<string, unknown>) ?? {},
  };
  return data;
}

export function backupFileName(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `angie-backup-${y}${m}${d}-${hh}${mm}.json`;
}

export function downloadBackup(data: IAppData): string {
  const name = backupFileName();
  const blob = new Blob([serialize(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return name;
}
