import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SIDEBAR_GROUPS,
  MAX_GROUPS,
  NAV_PATHS,
  addGroup,
  movePage,
  readSidebarGroups,
  removeGroup,
  renameGroup,
  sanitizeGroups,
} from '@/lib/sidebar';

const titles = (groups: { title: string }[]) => groups.map((g) => g.title);
const pathsOf = (groups: { title: string; paths: string[] }[], title: string) =>
  groups.find((g) => g.title === title)?.paths ?? [];

describe('侧栏文件夹结构', () => {
  it('没存过时用默认分组，覆盖全部页面', () => {
    const groups = readSidebarGroups({});
    expect(titles(groups)).toEqual(['概览', '学习', '生活', '系统']);
    const all = groups.flatMap((g) => g.paths);
    expect(all.slice().sort()).toEqual([...NAV_PATHS].sort());
  });

  it('存坏了回落默认，不会把入口弄丢', () => {
    expect(titles(sanitizeGroups('坏值'))).toEqual(titles(DEFAULT_SIDEBAR_GROUPS));
    expect(titles(sanitizeGroups([{ title: '' }]))).toEqual(titles(DEFAULT_SIDEBAR_GROUPS));
  });

  it('存档里漏掉的页面会补到最后一个分组', () => {
    const groups = sanitizeGroups([
      { id: 'a', title: '常用', paths: ['/todo'] },
      { id: 'b', title: '其余', paths: ['/ledger'] },
    ]);
    expect(pathsOf(groups, '常用')).toEqual(['/todo']);
    expect(pathsOf(groups, '其余')).toContain('/');
    const all = groups.flatMap((g) => g.paths);
    expect(all.slice().sort()).toEqual([...NAV_PATHS].sort());
  });

  it('不认识的页面和重复页面会被剔掉', () => {    const groups = sanitizeGroups([
      { id: 'a', title: '甲', paths: ['/todo', '/todo', '/hack', '/notes'] },
      { id: 'b', title: '乙', paths: ['/ledger'] },
    ]);
    expect(pathsOf(groups, '甲')).toEqual(['/todo', '/notes']);
    expect(groups.flatMap((g) => g.paths)).not.toContain('/hack');
  });

  it('新增分组追加在最后，重名和空名被拒', () => {
    const base = readSidebarGroups({});
    const added = addGroup(base, '考前突击');
    expect(added.groups).toHaveLength(base.length + 1);
    expect(added.groups[added.groups.length - 1].title).toBe('考前突击');
    expect(added.groups[added.groups.length - 1].paths).toEqual([]);
    expect(addGroup(base, '学习').error).toBe('已经有同名文件夹了');
    expect(addGroup(base, '  ').error).toBe('给文件夹起个名字');
  });

  it('分组数量到上限就拦住', () => {
    const many = Array.from({ length: MAX_GROUPS }, (_, i) => ({
      id: `g${i}`,
      title: `夹${i}`,
      paths: i === 0 ? [...NAV_PATHS] : [],
    }));
    expect(addGroup(many, '再来').error).toContain('最多');
    expect(addGroup(many, '再来').groups).toHaveLength(MAX_GROUPS);
  });

  it('新建的空文件夹会被保留，不会存进去就消失', () => {
    const base = readSidebarGroups({});
    const added = addGroup(base, '考前突击');
    const reloaded = sanitizeGroups(added.groups);
    expect(titles(reloaded)).toContain('考前突击');
    expect(reloaded.flatMap((g) => g.paths).slice().sort()).toEqual([...NAV_PATHS].sort());
  });

  it('改名保留页面，重名被拒', () => {
    const base = readSidebarGroups({});
    const renamed = renameGroup(base, 'study', '学习区');
    expect(titles(renamed.groups)).toContain('学习区');
    expect(pathsOf(renamed.groups, '学习区')).toEqual(['/todo', '/focus', '/schedule', '/notes']);
    expect(renameGroup(base, 'study', '生活').error).toBe('已经有同名文件夹了');
    expect(renameGroup(base, 'nope', '随便').error).toBe('这个文件夹已经不在了');
  });

  it('删分组把页面并到剩下的第一个文件夹', () => {
    const base = readSidebarGroups({});
    const removed = removeGroup(base, 'study');
    expect(titles(removed.groups)).not.toContain('学习');
    expect(pathsOf(removed.groups, '概览')).toEqual(
      expect.arrayContaining(['/', '/todo', '/focus', '/schedule', '/notes']),
    );
    expect(removed.groups.flatMap((g) => g.paths).slice().sort()).toEqual([...NAV_PATHS].sort());
    expect(removeGroup(base, 'bad-id').error).toBe('这个文件夹已经不在了');
  });

  it('只剩一个文件夹时不能删', () => {
    const single = [{ id: 'only', title: '全部', paths: [...NAV_PATHS] }];
    expect(removeGroup(single, 'only').error).toBe('至少留一个文件夹');
  });

  it('移动页面：从原分组拿掉，加到目标分组', () => {
    const base = readSidebarGroups({});
    const moved = movePage(base, '/notes', 'life');
    expect(pathsOf(moved.groups, '学习')).not.toContain('/notes');
    expect(pathsOf(moved.groups, '生活')).toContain('/notes');
    expect(moved.groups.flatMap((g) => g.paths).slice().sort()).toEqual([...NAV_PATHS].sort());
  });

  it('移动到原地或不存在的地方不出乱子', () => {
    const base = readSidebarGroups({});
    expect(movePage(base, '/notes', 'study').groups).toEqual(base);
    expect(movePage(base, '/notes', 'nope').error).toBe('目标文件夹不在了');
    expect(movePage(base, '/nope', 'study').error).toBe('没有这个页面');
  });
});
