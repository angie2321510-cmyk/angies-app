import { describe, expect, it } from 'vitest';
import { FOOD_DB, searchFoods } from '@/lib/food-db';

describe('P7 内置食物库', () => {
  it('至少 200 条，且每条都有名字和热量', () => {
    expect(FOOD_DB.length).toBeGreaterThanOrEqual(200);
    for (const food of FOOD_DB) {
      expect(food.name.length).toBeGreaterThan(0);
      expect(food.kcalPer100g).toBeGreaterThanOrEqual(0);
      expect(food.group.length).toBeGreaterThan(0);
    }
  });

  it('食物名与 id 不重复', () => {
    const names = new Set(FOOD_DB.map((f) => f.name));
    const ids = new Set(FOOD_DB.map((f) => f.id));
    expect(names.size).toBe(FOOD_DB.length);
    expect(ids.size).toBe(FOOD_DB.length);
  });

  it('关键词搜索按名称或分类命中', () => {
    const rice = searchFoods('米饭');
    expect(rice.length).toBeGreaterThan(0);
    expect(rice[0].name).toContain('米饭');

    const meat = searchFoods('荤菜', 5);
    expect(meat.length).toBe(5);
    expect(meat.every((f) => f.group === '荤菜')).toBe(true);
  });

  it('空关键词返回默认条数，查不到时返回空数组', () => {
    expect(searchFoods('', 5)).toHaveLength(5);
    expect(searchFoods('不存在的东西')).toHaveLength(0);
  });
});
