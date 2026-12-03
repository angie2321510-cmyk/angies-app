import { describe, expect, it } from 'vitest';
import {
  MAX_CATEGORIES,
  addCategory,
  normalizeCategoryName,
  readCategories,
  removeCategory,
  renameCategory,
  sanitizeCategories,
} from '@/lib/categories';

const BASE = ['作业', '竞赛', '其他'];

describe('分类清单工具', () => {
  it('名字去空白、压空格、超长截断', () => {
    expect(normalizeCategoryName('  雅思   口语  ')).toBe('雅思 口语');
    expect(normalizeCategoryName('一二三四五六七八九十十一十二十三')).toHaveLength(12);
    expect(normalizeCategoryName(undefined)).toBe('');
    expect(normalizeCategoryName(123)).toBe('');
  });

  it('新分类追加到末尾，重名（忽略大小写）报错', () => {
    expect(addCategory(BASE, '雅思').list).toEqual([...BASE, '雅思']);
    expect(addCategory(BASE, '  雅思 ').list).toEqual([...BASE, '雅思']);
    expect(addCategory([...BASE, 'Ielts'], 'IELTS').error).toBe('已经有这个分类了');
  });

  it('空名字不能新增', () => {
    expect(addCategory(BASE, '   ').error).toBe('名字不能为空');
  });

  it('数量到上限后不再新增', () => {
    const full = Array.from({ length: MAX_CATEGORIES }, (_, i) => `类${i + 1}`);
    expect(addCategory(full, '再来一个').error).toContain('最多留');
  });

  it('改名替换原位置，重名与空名被拒', () => {
    expect(renameCategory(BASE, '竞赛', '比赛').list).toEqual(['作业', '比赛', '其他']);
    expect(renameCategory(BASE, '竞赛', '其他').error).toBe('已经有这个分类了');
    expect(renameCategory(BASE, '竞赛', '  ').error).toBe('名字不能为空');
    expect(renameCategory(BASE, '不存在', '随便').error).toBe('这个分类已经不存在了');
  });

  it('改成同名视为无变化', () => {
    expect(renameCategory(BASE, '作业', '作业').list).toEqual(BASE);
  });

  it('删除分类，但至少留一个', () => {
    expect(removeCategory(BASE, '竞赛').list).toEqual(['作业', '其他']);
    expect(removeCategory(['只有一个'], '只有一个').error).toBe('至少留一个分类');
    expect(removeCategory(BASE, '不存在').error).toBe('这个分类已经不存在了');
  });

  it('存档里的清单会被洗净：去重、丢非法、空了回默认', () => {
    expect(sanitizeCategories(['作业', ' 作业 ', '', '雅思'], BASE)).toEqual(['作业', '雅思']);
    expect(sanitizeCategories([], BASE)).toEqual(BASE);
    expect(sanitizeCategories('坏值', BASE)).toEqual(BASE);
    expect(sanitizeCategories([1, null, {}], BASE)).toEqual(BASE);
  });

  it('从 settings 读清单，没存过就是默认', () => {
    expect(readCategories({}, 'todoCategories', BASE)).toEqual(BASE);
    expect(readCategories({ todoCategories: ['雅思'] }, 'todoCategories', BASE)).toEqual(['雅思']);
    expect(readCategories(undefined, 'noteCategories', BASE)).toEqual(BASE);
  });
});
