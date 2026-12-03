import { describe, expect, it } from 'vitest';
import {
  addHabit,
  addLedgerEntry,
  addMeal,
  addNote,
  addStudyPlan,
  addTodo,
  createEmptyData,
  removeTodo,
  toggleHabitCheckin,
  toggleTodo,
  updateNote,
  upsertBodyRecord,
  upsertCourse,
} from '@/store/mutations';

describe('P1 待办与课程操作', () => {
  it('新增待办会去空格并置于列表最前', () => {
    let data = createEmptyData();
    data = addTodo(data, { title: '  写作业  ', dueDate: '2026-12-03', category: '作业' });
    expect(data.todos).toHaveLength(1);
    expect(data.todos[0].title).toBe('写作业');
    expect(data.todos[0].done).toBe(false);
    expect(data.todos[0].completedAt).toBeNull();
  });

  it('勾选完成会写入完成时间，取消会清空', () => {
    let data = addTodo(createEmptyData(), {
      title: '交作业',
      dueDate: null,
      category: '作业',
    });
    const id = data.todos[0].id;
    data = toggleTodo(data, id, '2026-12-03T10:00:00.000Z');
    expect(data.todos[0].done).toBe(true);
    expect(data.todos[0].completedAt).toBe('2026-12-03T10:00:00.000Z');
    data = toggleTodo(data, id, '2026-12-03T11:00:00.000Z');
    expect(data.todos[0].done).toBe(false);
    expect(data.todos[0].completedAt).toBeNull();
  });

  it('删除待办只影响目标项', () => {
    let data = addTodo(createEmptyData(), { title: 'A', dueDate: null, category: '其他' });
    data = addTodo(data, { title: 'B', dueDate: null, category: '其他' });
    const removeId = data.todos.find((t) => t.title === 'A')?.id ?? '';
    data = removeTodo(data, removeId);
    expect(data.todos).toHaveLength(1);
    expect(data.todos[0].title).toBe('B');
  });

  it('同一格课程会被覆盖而不是叠加', () => {
    let data = upsertCourse(createEmptyData(), {
      weekday: 1,
      period: 1,
      name: '高等数学',
      location: 'A101',
      color: 'pine',
    });
    data = upsertCourse(data, {
      weekday: 1,
      period: 1,
      name: '线性代数',
      location: 'B202',
      color: 'sand',
    });
    expect(data.courses).toHaveLength(1);
    expect(data.courses[0].name).toBe('线性代数');
  });

  it('不同节次的课程互不影响', () => {
    let data = upsertCourse(createEmptyData(), {
      weekday: 1,
      period: 1,
      name: 'A',
      location: '',
      color: 'pine',
    });
    data = upsertCourse(data, {
      weekday: 1,
      period: 2,
      name: 'B',
      location: '',
      color: 'sand',
    });
    expect(data.courses).toHaveLength(2);
  });
});

describe('P1 学习计划、笔记、记账、饮食', () => {
  it('学习计划默认未完成', () => {
    const data = addStudyPlan(createEmptyData(), {
      date: '2026-12-03',
      content: '雅思听力',
      minutes: 60,
    });
    expect(data.studyPlans[0].done).toBe(false);
    expect(data.studyPlans[0].minutes).toBe(60);
  });

  it('编辑笔记会写入更新时间', () => {
    let data = addNote(createEmptyData(), '选题初稿', '自媒体选题');
    const id = data.notes[0].id;
    data = updateNote(data, id, { content: '选题定稿' }, '2026-12-03T12:00:00.000Z');
    expect(data.notes[0].content).toBe('选题定稿');
    expect(data.notes[0].updatedAt).toBe('2026-12-03T12:00:00.000Z');
  });

  it('记账按录入原样保存金额与分类', () => {
    const data = addLedgerEntry(createEmptyData(), {
      type: '支出',
      amount: 30.5,
      category: '吃饭',
      note: '食堂',
      date: '2026-12-03',
    });
    expect(data.ledger[0].amount).toBe(30.5);
    expect(data.ledger[0].category).toBe('吃饭');
  });

  it('饮食记录保留克数与来源', () => {
    const data = addMeal(createEmptyData(), {
      name: '米饭',
      kcal: 232,
      grams: 200,
      slot: '午餐',
      date: '2026-12-03',
      source: 'db',
    });
    expect(data.meals[0].kcal).toBe(232);
    expect(data.meals[0].grams).toBe(200);
  });
});

describe('P1 习惯与身体', () => {
  it('打卡可切换并保持日期有序', () => {
    let data = addHabit(createEmptyData(), '运动');
    const id = data.habits[0].id;
    data = toggleHabitCheckin(data, id, '2026-12-03');
    data = toggleHabitCheckin(data, id, '2026-12-01');
    expect(data.habits[0].checkins).toEqual(['2026-12-01', '2026-12-03']);
    data = toggleHabitCheckin(data, id, '2026-12-03');
    expect(data.habits[0].checkins).toEqual(['2026-12-01']);
  });

  it('同一天体重记录会覆盖并保留原 id', () => {
    let data = upsertBodyRecord(createEmptyData(), {
      date: '2026-12-03',
      weight: 111.5,
      waist: 70,
      hip: null,
      thigh: null,
      arm: null,
    });
    const firstId = data.bodyRecords[0].id;
    data = upsertBodyRecord(data, {
      date: '2026-12-03',
      weight: 110.8,
      waist: 69,
      hip: 90,
      thigh: null,
      arm: null,
    });
    expect(data.bodyRecords).toHaveLength(1);
    expect(data.bodyRecords[0].id).toBe(firstId);
    expect(data.bodyRecords[0].weight).toBe(110.8);
    expect(data.bodyRecords[0].hip).toBe(90);
  });
});
