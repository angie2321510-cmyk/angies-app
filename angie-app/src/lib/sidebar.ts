// EXPORTS: SidebarGroup, MAX_GROUPS, MAX_GROUP_TITLE, DEFAULT_SIDEBAR_GROUPS,
// sanitizeGroups, readSidebarGroups, addGroup, renameGroup, removeGroup, movePage, SidebarOp

import { PRIMARY_NAV, SETTINGS_NAV } from '@/components/nav-items';

/**
 * 左侧「所有文件夹」的分组结构。
 * 分组只管「哪些页面放在哪个文件夹里」，页面本身是固定的，所以这里保证
 * 每个页面出现且只出现一次；存档里缺的会被补回来，不会因为改坏了就丢入口。
 */

export interface SidebarGroup {
  id: string;
  title: string;
  paths: string[];
}

export interface SidebarOp {
  groups: SidebarGroup[];
  error?: string;
}

export const MAX_GROUPS = 6;
export const MAX_GROUP_TITLE = 10;

/** 默认分组，和改造前的侧栏一致 */
export const DEFAULT_SIDEBAR_GROUPS: SidebarGroup[] = [
  { id: 'overview', title: '概览', paths: ['/'] },
  {
    id: 'study',
    title: '学习',
    paths: ['/todo', '/focus', '/schedule', '/notes'],
  },
  {
    id: 'life',
    title: '生活',
    paths: ['/ledger', '/diet', '/habits', '/body'],
  },
  { id: 'system', title: '系统', paths: [SETTINGS_NAV.path] },
];

/** 所有可能出现在侧栏里的页面 */
export const NAV_PATHS: string[] = [...PRIMARY_NAV.map((item) => item.path), SETTINGS_NAV.path];

function normalizeTitle(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_GROUP_TITLE);
}

function cloneGroups(groups: SidebarGroup[]): SidebarGroup[] {
  return groups.map((group) => ({ ...group, paths: [...group.paths] }));
}

/** 洗一份分组：丢掉不认识的页面、去重、补回缺失页面、压掉空分组 */
export function sanitizeGroups(raw: unknown): SidebarGroup[] {
  const fallback = cloneGroups(DEFAULT_SIDEBAR_GROUPS);
  if (!Array.isArray(raw)) return fallback;

  const seen = new Set<string>();
  const groups: SidebarGroup[] = [];

  raw.forEach((item, index) => {
    if (typeof item !== 'object' || item === null) return;
    const row = item as Record<string, unknown>;
    const title = normalizeTitle(row.title);
    if (!title) return;
    const paths: string[] = [];
    if (Array.isArray(row.paths)) {
      for (const path of row.paths) {
        if (typeof path !== 'string') continue;
        if (!NAV_PATHS.includes(path)) continue;
        if (seen.has(path)) continue;
        seen.add(path);
        paths.push(path);
      }
    }
    groups.push({
      id: typeof row.id === 'string' && row.id ? row.id : `g${index + 1}`,
      title,
      paths,
    });
  });

  // 一个能用的分组都没有（存坏了）：整份回落到默认
  if (groups.length === 0) return fallback;

  // 存档里没有的页面，补进最后那个「有内容」的分组（没有就补进第一个），保证入口不丢
  const missing = NAV_PATHS.filter((path) => !seen.has(path));
  if (missing.length > 0) {
    let anchor = -1;
    for (let i = groups.length - 1; i >= 0; i -= 1) {
      if (groups[i].paths.length > 0) {
        anchor = i;
        break;
      }
    }
    if (anchor < 0) anchor = 0;
    groups[anchor].paths.push(...missing);
  }

  // 新建的空文件夹要留着，不然刚加完就消失
  return groups.slice(0, MAX_GROUPS);
}

export function readSidebarGroups(settings: Record<string, unknown> | undefined): SidebarGroup[] {
  return sanitizeGroups(settings?.sidebarGroups);
}

/** 新建一个分组，放在最后 */
export function addGroup(groups: SidebarGroup[], rawTitle: string): SidebarOp {
  const title = normalizeTitle(rawTitle);
  if (!title) return { groups, error: '给文件夹起个名字' };
  if (groups.length >= MAX_GROUPS) return { groups, error: `最多 ${MAX_GROUPS} 个文件夹` };
  if (groups.some((group) => group.title === title)) {
    return { groups, error: '已经有同名文件夹了' };
  }
  return {
    groups: [...groups, { id: `g_${Date.now().toString(36)}`, title, paths: [] }],
  };
}

export function renameGroup(groups: SidebarGroup[], id: string, rawTitle: string): SidebarOp {
  const title = normalizeTitle(rawTitle);
  const target = groups.find((group) => group.id === id);
  if (!target) return { groups, error: '这个文件夹已经不在了' };
  if (!title) return { groups, error: '给文件夹起个名字' };
  if (title === target.title) return { groups };
  if (groups.some((group) => group.title === title)) {
    return { groups, error: '已经有同名文件夹了' };
  }
  return {
    groups: groups.map((group) => (group.id === id ? { ...group, title } : group)),
  };
}

/** 删掉一个分组：里面的页面并到剩下的第一个文件夹，页面不会丢 */
export function removeGroup(groups: SidebarGroup[], id: string): SidebarOp {
  if (groups.length <= 1) return { groups, error: '至少留一个文件夹' };
  const target = groups.find((group) => group.id === id);
  if (!target) return { groups, error: '这个文件夹已经不在了' };
  const rest = groups.filter((group) => group.id !== id);
  if (target.paths.length === 0) return { groups: rest };
  const next = cloneGroups(rest);
  next[0].paths.push(...target.paths);
  return { groups: next };
}

/** 把某个页面挪到另一个分组 */
export function movePage(groups: SidebarGroup[], path: string, toId: string): SidebarOp {
  if (!NAV_PATHS.includes(path)) return { groups, error: '没有这个页面' };
  if (!groups.some((group) => group.id === toId)) return { groups, error: '目标文件夹不在了' };
  if (groups.some((group) => group.id === toId && group.paths.includes(path))) return { groups };
  const next = cloneGroups(groups).map((group) => ({
    ...group,
    paths: group.paths.filter((item) => item !== path),
  }));
  const target = next.find((group) => group.id === toId);
  if (!target) return { groups, error: '目标文件夹不在了' };
  target.paths.push(path);
  return { groups: next };
}
