import { describe, expect, it } from 'vitest';
import { addHabit, createEmptyData } from '@/store/mutations';
import {
  TargetKcal,
  bodyStats,
  buildTodayTimeline,
  categoryBreakdown,
  countTodayTodo,
  groupTodos,
  habitStreak,
  last7DaysKcal,
  ledgerInRange,
  ledgerSummary,
  periodTime,
  parseKcalTarget,
  parseTargetWeight,
  readKcalTarget,
  readTargetWeight,
  sumMeals,
  todayCourses,
  weeklyLedger,
} from '@/store/selectors';
import type { ILedgerEntry, IMeal, ITodo } from '@/lib/types';

const TODAY = '2026-12-03'; // 周四

function todo(partial: Partial<ITodo> & { id: string }): ITodo {
  return {
    title: partial.id,
    dueDate: null,
    category: '其他',
    done: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    completedAt: null,
    ...partial,
  };
}

function entry(p: Partial<ILedgerEntry> & { id: string }): ILedgerEntry {
  return {
    type: '支出',
    amount: 10,
    category: '吃饭',
    note: '',
    date: TODAY,
    ...p,
  };
}

describe('P1 待办分组与统计', () => {
  it('按逾期 / 今天 / 本周 / 以后分组', () => {
    const todos = [
      todo({ id: 'overdue', dueDate: '2026-12-01' }),
      todo({ id: 'today', dueDate: TODAY }),
      todo({ id: 'week', dueDate: '2026-12-05' }),
      todo({ id: 'later', dueDate: '2026-12-20' }),
      todo({ id: 'nodue', dueDate: null }),
      todo({ id: 'doneOverdue', dueDate: '2026-12-01', done: true }),
    ];
    const g = groupTodos(todos, TODAY);
    expect(g.overdue.map((t) => t.id)).toEqual(['overdue']);
    expect(g.today.map((t) => t.id)).toEqual(['today']);
    expect(g.week.map((t) => t.id)).toEqual(['week']);
    expect(g.later.map((t) => t.id).sort()).toEqual(['later', 'nodue']);
  });

  it('周日当天仍算本周', () => {
    const g = groupTodos([todo({ id: 'sun', dueDate: '2026-12-06' })], TODAY);
    expect(g.week).toHaveLength(1);
  });

  it('今日待办完成数统计', () => {
    const todos = [
      todo({ id: 'a', dueDate: TODAY }),
      todo({ id: 'b', dueDate: TODAY, done: true }),
      todo({ id: 'c', dueDate: '2026-12-05' }),
    ];
    expect(countTodayTodo(todos, TODAY)).toEqual({ done: 1, total: 2 });
  });
});

describe('P1 今日时间线', () => {
  it('逾期置顶，课程按节次、计划与今日待办依次排列', () => {
    const data = createEmptyData();
    data.courses.push({
      id: 'c1',
      weekday: 4,
      period: 2,
      name: '概率论',
      location: 'A201',
      color: 'pine',
    });
    data.courses.push({
      id: 'c0',
      weekday: 4,
      period: 1,
      name: '英语',
      location: '',
      color: 'sand',
    });
    data.studyPlans.push({
      id: 'p1',
      date: TODAY,
      content: '雅思听力',
      minutes: 60,
      done: false,
      createdAt: '2026-12-01T00:00:00.000Z',
    });
    data.todos.push(todo({ id: 't1', dueDate: '2026-12-01' }));
    data.todos.push(todo({ id: 't2', dueDate: TODAY }));

    const timeline = buildTodayTimeline(data, TODAY);
    expect(timeline[0].kind).toBe('todo');
    expect(timeline[0].overdueDays).toBe(2);
    expect(timeline[1].title).toBe('英语');
    expect(timeline[2].title).toBe('概率论');
    expect(timeline[3].kind).toBe('plan');
    expect(timeline[4].kind).toBe('todo');
  });

  it('只取今天这个星期几的课程', () => {
    const data = createEmptyData();
    data.courses.push({
      id: 'c1',
      weekday: 5,
      period: 1,
      name: '周五课',
      location: '',
      color: 'pine',
    });
    expect(todayCourses(data, TODAY)).toHaveLength(0);
  });

  it('节次时间按 45 分钟一节、课间 10 分钟推算', () => {
    expect(periodTime(1)).toMatchObject({ start: '08:00', end: '08:45', startMin: 480 });
    expect(periodTime(2)).toMatchObject({ start: '08:55', end: '09:40' });
    expect(periodTime(8)).toMatchObject({ start: '14:25', end: '15:10' });
  });
});

describe('P1 饮食统计', () => {
  const meals: IMeal[] = [
    { id: 'm1', name: '米饭', kcal: 232, grams: 200, slot: '午餐', date: TODAY, source: 'db' },
    { id: 'm2', name: '鸡蛋', kcal: 72, grams: 50, slot: '早餐', date: TODAY, source: 'db' },
    { id: 'm3', name: '昨天的', kcal: 500, grams: null, slot: '晚餐', date: '2026-12-02', source: 'manual' },
  ];

  it('今日已摄入按当天求和并取整', () => {
    expect(sumMeals(meals, TODAY)).toBe(304);
  });

  it('近 7 天返回 7 个点且末位是今天', () => {
    const series = last7DaysKcal(meals, TODAY);
    expect(series).toHaveLength(7);
    expect(series[6]).toEqual({ date: TODAY, kcal: 304 });
    expect(series[5]).toEqual({ date: '2026-12-02', kcal: 500 });
    expect(TargetKcal.max).toBe(1450);
  });
});

describe('P1 记账统计', () => {
  const ledger: ILedgerEntry[] = [
    entry({ id: 'e1', amount: 30 }),
    entry({ id: 'e2', amount: 20, category: '交通' }),
    entry({ id: 'e3', type: '收入', amount: 200, category: '兼职' }),
    entry({ id: 'e4', amount: 99, category: '购物', date: '2026-11-15' }),
    entry({ id: 'e5', type: '收入', amount: 1000, category: '生活费', date: '2026-10-01' }),
  ];

  it('本月汇总只统计本月', () => {
    expect(ledgerSummary(ledger, 'thisMonth', TODAY)).toEqual({
      income: 200,
      expense: 50,
      balance: 150,
    });
  });

  it('上月汇总跨年也能算对', () => {
    expect(ledgerSummary(ledger, 'lastMonth', TODAY)).toEqual({
      income: 0,
      expense: 99,
      balance: -99,
    });
  });

  it('全部范围包含所有记录', () => {
    expect(ledgerSummary(ledger, 'all', TODAY)).toEqual({
      income: 1200,
      expense: 149,
      balance: 1051,
    });
  });

  it('分类构成只算支出且占比之和为 1', () => {
    const slices = categoryBreakdown(ledger, 'thisMonth', TODAY);
    expect(slices.map((s) => s.category)).toEqual(['吃饭', '交通']);
    expect(slices[0].amount).toBe(30);
    const sum = slices.reduce((acc, s) => acc + s.ratio, 0);
    expect(Math.round(sum * 1000) / 1000).toBe(1);
  });

  it('本周收支从周一开始', () => {
    expect(weeklyLedger(ledger, TODAY)).toEqual({
      income: 200,
      expense: 50,
      balance: 150,
    });
  });

  it('范围筛选不影响原数组', () => {
    const before = ledger.length;
    ledgerInRange(ledger, 'thisMonth', TODAY);
    expect(ledger).toHaveLength(before);
  });
});

describe('P1 习惯与身体统计', () => {
  it('今天已打卡则从今天往前连续计数', () => {
    const habit = { ...addHabit(createEmptyData(), '运动').habits[0] };
    habit.checkins = ['2026-12-01', '2026-12-02', '2026-12-03'];
    expect(habitStreak(habit, TODAY)).toBe(3);
  });

  it('今天未打卡则从昨天往前计数', () => {
    const habit = { ...addHabit(createEmptyData(), '早睡').habits[0] };
    habit.checkins = ['2026-11-30', '2026-12-01', '2026-12-02'];
    expect(habitStreak(habit, TODAY)).toBe(3);
  });

  it('中间断一天即停止', () => {
    const habit = { ...addHabit(createEmptyData(), '早睡').habits[0] };
    habit.checkins = ['2026-12-03', '2026-12-01'];
    expect(habitStreak(habit, TODAY)).toBe(1);
  });

  it('体重统计计算当前值、距目标与近 7 天变化', () => {
    const stats = bodyStats(
      [
        { id: 'b1', date: '2026-11-25', weight: 113, waist: null, hip: null, thigh: null, arm: null },
        { id: 'b2', date: '2026-12-01', weight: 112, waist: null, hip: null, thigh: null, arm: null },
        { id: 'b3', date: TODAY, weight: 111, waist: null, hip: null, thigh: null, arm: null },
      ],
      TODAY,
    );
    expect(stats.current).toBe(111);
    expect(stats.gapToTarget).toBe(6);
    expect(stats.weekDelta).toBe(-2);
  });

  it('没有记录时统计为空', () => {
    expect(bodyStats([], TODAY)).toEqual({
      current: null,
      gapToTarget: null,
      weekDelta: null,
    });
  });

  it('距目标跟着传入的目标体重走', () => {
    const records = [
      { id: 'b1', date: TODAY, weight: 111, waist: null, hip: null, thigh: null, arm: null },
    ];
    expect(bodyStats(records, TODAY, 108).gapToTarget).toBe(3);
    expect(bodyStats(records, TODAY, 111).gapToTarget).toBe(0);
    expect(bodyStats(records, TODAY, 112).gapToTarget).toBe(-1);
  });

  it('目标体重只收 30–300 之间的数，允许一位小数', () => {
    expect(parseTargetWeight('105')).toBe(105);
    expect(parseTargetWeight('108.5')).toBe(108.5);
    expect(parseTargetWeight(' 104.26 ')).toBe(104.3);
    expect(parseTargetWeight(30)).toBe(30);
    expect(parseTargetWeight(300)).toBe(300);
    expect(parseTargetWeight('29.9')).toBeNull();
    expect(parseTargetWeight('301')).toBeNull();
    expect(parseTargetWeight('')).toBeNull();
    expect(parseTargetWeight('abc')).toBeNull();
    expect(parseTargetWeight(undefined)).toBeNull();
  });

  it('存档里没有或存坏的目标体重回落到 105', () => {
    expect(readTargetWeight({})).toBe(105);
    expect(readTargetWeight({ targetWeight: 'oops' })).toBe(105);
    expect(readTargetWeight({ targetWeight: -3 })).toBe(105);
    expect(readTargetWeight({ targetWeight: '102.5' })).toBe(102.5);
  });
});

describe('P2 热量目标可调', () => {
  it('默认就是 1200–1450，满格 1800', () => {
    expect(readKcalTarget({})).toEqual({ min: 1200, max: 1450, scale: 1800 });
    expect(readKcalTarget(undefined)).toEqual({ min: 1200, max: 1450, scale: 1800 });
  });

  it('读存档里的自定义目标', () => {
    expect(readKcalTarget({ kcalTarget: { min: 1300, max: 1500 } })).toEqual({
      min: 1300,
      max: 1500,
      scale: 1800,
    });
  });

  it('上限抬高时满格跟着放宽', () => {
    expect(readKcalTarget({ kcalTarget: { min: 1600, max: 2000 } }).scale).toBe(2200);
  });

  it('下限必须小于上限，范围 800–4000，且是整数', () => {
    expect(parseKcalTarget(1200, 1450)).toEqual({ min: 1200, max: 1450 });
    expect(parseKcalTarget('1200', '1450')).toEqual({ min: 1200, max: 1450 });
    expect(parseKcalTarget(1500, 1500)).toBeNull();
    expect(parseKcalTarget(1600, 1500)).toBeNull();
    expect(parseKcalTarget(700, 1450)).toBeNull();
    expect(parseKcalTarget(1200, 4100)).toBeNull();
    expect(parseKcalTarget(1200.5, 1450)).toBeNull();
    expect(parseKcalTarget('', '')).toBeNull();
  });

  it('存坏的设置回落默认', () => {
    expect(readKcalTarget({ kcalTarget: { min: 'x', max: 1450 } })).toEqual({
      min: 1200,
      max: 1450,
      scale: 1800,
    });
    expect(readKcalTarget({ kcalTarget: { min: 1800, max: 1200 } })).toEqual({
      min: 1200,
      max: 1450,
      scale: 1800,
    });
  });
});
