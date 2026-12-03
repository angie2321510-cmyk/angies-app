import { describe, expect, it } from 'vitest';
import { createEmptyData } from '@/store/mutations';
import {
  STORAGE_KEY,
  backupFileName,
  loadData,
  parseImport,
  saveData,
  serialize,
} from '@/store/storage';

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
    saveData(data);
    const loaded = loadData();
    expect(loaded.recovered).toBe(false);
    expect(loaded.data.todos).toHaveLength(1);
    expect(loaded.data.todos[0].title).toBe('写作业');
  });

  it('存档内容损坏时回退为空存档并标记 recovered', () => {
    localStorage.setItem(STORAGE_KEY, '这不是 JSON');
    const loaded = loadData();
    expect(loaded.recovered).toBe(true);
    expect(loaded.data.todos).toEqual([]);
    expect(loaded.data.habits).toEqual([]);
  });

  it('缺少字段的旧存档会被补齐为空数组', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, todos: [] }));
    const loaded = loadData();
    expect(loaded.recovered).toBe(false);
    expect(Array.isArray(loaded.data.ledger)).toBe(true);
    expect(loaded.data.ledger).toEqual([]);
  });

  it('从未使用过时返回空存档且不报错', () => {
    const loaded = loadData();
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
    saveData(data);
    expect(() => parseImport('{"version":1}')).toThrow();
    expect(loadData().data.notes).toHaveLength(1);
  });
});
