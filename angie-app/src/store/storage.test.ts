import { describe, expect, it } from 'vitest';
import { createEmptyData } from '@/store/mutations';
import {
  LEGACY_STORAGE_KEY,
  backupFileName,
  loadData,
  migrateLegacyData,
  parseImport,
  saveData,
  serialize,
  storageKeyFor,
} from '@/store/storage';

const UID = 'u-test';

describe('P1 本地存储', () => {
  it('保存后能原样读回', () => {
    const data = createEmptyData();
    data.todos.push({
      id: 't1',
      title: '写作业',
      dueDate: '2026-12-03',
      category: '作业',
      done: false,
      createdAt: '2026-12-03T01:00:00.000Z',
      completedAt: null,
    });
    saveData(data, UID);
    const loaded = loadData(UID);
    expect(loaded.recovered).toBe(false);
    expect(loaded.data.todos).toHaveLength(1);
    expect(loaded.data.todos[0].title).toBe('写作业');
  });

  it('每个用户一份存档，互不覆盖', () => {
    const mine = createEmptyData();
    mine.notes.push({
      id: 'n1',
      content: '我的想法',
      category: '未分类',
      createdAt: '2026-12-03T01:00:00.000Z',
      updatedAt: null,
    });
    saveData(mine, 'u-a');
    saveData(createEmptyData(), 'u-b');

    expect(loadData('u-a').data.notes).toHaveLength(1);
    expect(loadData('u-b').data.notes).toHaveLength(0);
    expect(storageKeyFor('u-a')).toBe('angie-app:v1:u-a');
  });

  it('旧版单存档会迁移给新用户，且不改动旧键', () => {
    const legacy = createEmptyData();
    legacy.notes.push({
      id: 'n0',
      content: '加账号之前写的',
      category: '未分类',
      createdAt: '2026-12-03T01:00:00.000Z',
      updatedAt: null,
    });
    localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

    expect(migrateLegacyData('u-first')).toBe(true);
    expect(loadData('u-first').data.notes).toHaveLength(1);
    expect(localStorage.getItem(LEGACY_STORAGE_KEY)).not.toBeNull();

    // 已经有自己存档时不覆盖
    expect(migrateLegacyData('u-first')).toBe(false);
  });

  it('存档内容损坏时回退为空存档并标记 recovered', () => {
    localStorage.setItem(storageKeyFor(UID), '这不是 JSON');
    const loaded = loadData(UID);
    expect(loaded.recovered).toBe(true);
    expect(loaded.data.todos).toEqual([]);
    expect(loaded.data.habits).toEqual([]);
  });

  it('缺少字段的旧存档会被补齐为空数组', () => {
    localStorage.setItem(storageKeyFor(UID), JSON.stringify({ version: 1, todos: [] }));
    const loaded = loadData(UID);
    expect(loaded.recovered).toBe(false);
    expect(Array.isArray(loaded.data.ledger)).toBe(true);
    expect(loaded.data.ledger).toEqual([]);
  });

  it('从未使用过时返回空存档且不报错', () => {
    const loaded = loadData(UID);
    expect(loaded.recovered).toBe(false);
    expect(serialize(loaded.data)).toContain('"version": 1');
  });

  it('备份文件名为 angie-backup-YYYYMMDD-HHmm.json', () => {
    expect(backupFileName(new Date(2026, 11, 3, 9, 5))).toBe(
      'angie-backup-20261203-0905.json',
    );
  });
});

describe('P1 导入校验', () => {
  const valid = {
    version: 1,
    todos: [],
    courses: [],
    studyPlans: [],
    notes: [],
    ledger: [],
    meals: [],
    habits: [],
    bodyRecords: [],
  };

  it('合法备份能解析', () => {
    const data = parseImport(JSON.stringify(valid));
    expect(data.version).toBe(1);
    expect(data.settings).toEqual({});
  });

  it('旧备份缺少陪学模块时会补成空数组，不挡导入', () => {
    const data = parseImport(JSON.stringify(valid));
    expect(data.focusTasks).toEqual([]);
    expect(data.pomodoroRecords).toEqual([]);
  });

  it('陪学模块的记录字段不对会被拒绝', () => {
    const bad = { ...valid, pomodoroRecords: [{ id: 'p1' }] };
    expect(() => parseImport(JSON.stringify(bad))).toThrow(
      'pomodoroRecords 的记录缺少 minutes',
    );
  });

  it('非 JSON 文件被拒绝', () => {
    expect(() => parseImport('not json')).toThrow('文件不是合法的 JSON');
  });

  it('顶层不是对象被拒绝', () => {
    expect(() => parseImport('[]')).toThrow('顶层不是对象');
  });

  it('缺 version 被拒绝', () => {
    const { version, ...rest } = valid;
    void version;
    expect(() => parseImport(JSON.stringify(rest))).toThrow('缺少 version');
  });

  it('缺少模块列表被拒绝', () => {
    const bad = { ...valid } as Record<string, unknown>;
    delete bad.habits;
    expect(() => parseImport(JSON.stringify(bad))).toThrow('缺少 habits 列表');
  });

  it('记录缺少必填字段被拒绝', () => {
    const bad = { ...valid, todos: [{ id: 'x' }] };
    expect(() => parseImport(JSON.stringify(bad))).toThrow('todos 的记录缺少 title');
  });

  it('校验失败不会破坏现有数据', () => {
    const data = createEmptyData();
    data.notes.push({
      id: 'n1',
      content: '保留我',
      category: '未分类',
      createdAt: '2026-12-03T01:00:00.000Z',
      updatedAt: null,
    });
    saveData(data, UID);
    expect(() => parseImport('{"version":1}')).toThrow();
    expect(loadData(UID).data.notes).toHaveLength(1);
  });
});
