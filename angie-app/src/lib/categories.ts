// EXPORTS: MAX_CATEGORY_NAME, MAX_CATEGORIES, normalizeCategoryName, sanitizeCategories,
// readCategories, addCategory, renameCategory, removeCategory, CategoryOp

/**
 * 分类清单（待办 / 灵感）的增删改工具。
 * 清单本身存在 data.settings 里，跟着账号走；这里只做校验和纯函数变换，
 * 落库和「已有条目跟着改」由页面负责。
 */

/** 单个分类名最长多少字 */
export const MAX_CATEGORY_NAME = 12;

/** 最多能留几个分类 */
export const MAX_CATEGORIES = 12;

export interface CategoryOp {
  list: string[];
  error?: string;
}

/** 去掉首尾空白与多余空格，超长直接截断 */
export function normalizeCategoryName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_CATEGORY_NAME);
}

/** 把存档里的值洗成干净的清单；空 / 存坏 / 全非法时回落到默认 */
export function sanitizeCategories(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  const out: string[] = [];
  for (const item of raw) {
    const name = normalizeCategoryName(item);
    if (!name) continue;
    if (out.some((existing) => existing.toLowerCase() === name.toLowerCase())) continue;
    out.push(name);
    if (out.length >= MAX_CATEGORIES) break;
  }
  return out.length > 0 ? out : [...fallback];
}

/** 从 settings 里读清单 */
export function readCategories(
  settings: Record<string, unknown> | undefined,
  key: string,
  fallback: string[],
): string[] {
  return sanitizeCategories(settings?.[key], fallback);
}

/** 新增一个分类 */
export function addCategory(list: string[], raw: string): CategoryOp {
  const name = normalizeCategoryName(raw);
  if (!name) return { list, error: '名字不能为空' };
  if (list.length >= MAX_CATEGORIES) return { list, error: `最多留 ${MAX_CATEGORIES} 个分类` };
  if (list.some((item) => item.toLowerCase() === name.toLowerCase())) {
    return { list, error: '已经有这个分类了' };
  }
  return { list: [...list, name] };
}

/** 改名；改成同名视为无变化 */
export function renameCategory(list: string[], from: string, raw: string): CategoryOp {
  if (!list.includes(from)) return { list, error: '这个分类已经不存在了' };
  const name = normalizeCategoryName(raw);
  if (!name) return { list, error: '名字不能为空' };
  if (name === from) return { list };
  if (list.some((item) => item.toLowerCase() === name.toLowerCase())) {
    return { list, error: '已经有这个分类了' };
  }
  return { list: list.map((item) => (item === from ? name : item)) };
}

/** 删掉一个分类；至少要留一个，否则没地方放新内容 */
export function removeCategory(list: string[], name: string): CategoryOp {
  if (!list.includes(name)) return { list, error: '这个分类已经不存在了' };
  if (list.length <= 1) return { list, error: '至少留一个分类' };
  return { list: list.filter((item) => item !== name) };
}
