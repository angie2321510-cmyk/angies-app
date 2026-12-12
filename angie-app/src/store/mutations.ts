import type {
  IAppData,
  IBodyRecord,
  BodyInput,
  ICourse,
  CourseInput,
  IFocusTask,
  IHabit,
  ILedgerEntry,
  LedgerInput,
  IMeal,
  MealInput,
  INote,
  NoteCategory,
  IPomodoroRecord,
  IStudyPlan,
  StudyPlanInput,
  ITodo,
  ReminderInput,
  TodoInput,
} from '@/lib/types';
import { newId } from '@/lib/id';
import { makeReminder, snoozeReminder } from '@/lib/reminders';

/**
 * EXPORTS: createEmptyData, addTodo, updateTodo, toggleTodo, removeTodo,
 * addReminder, replaceReminder, removeReminder, clearReminders, snoozeTodoReminder,
 * findCourseAt, upsertCourse, removeCourse, addStudyPlan, updateStudyPlan,
 * toggleStudyPlan, removeStudyPlan, addNote, updateNote, removeNote,
 * addLedgerEntry, updateLedgerEntry, removeLedgerEntry, addMeal, updateMeal,
 * removeMeal, addHabit, toggleHabitCheckin, removeHabit, upsertBodyRecord,
 * removeBodyRecord, addFocusTask, toggleFocusTask, removeFocusTask,
 * addPomodoroRecord
 */

function nowIso(now?: string): string {
  return now ?? new Date().toISOString();
}

export function createEmptyData(): IAppData {
  return {
    version: 1,
    todos: [],
    courses: [],
    studyPlans: [],
    notes: [],
    ledger: [],
    meals: [],
    habits: [],
    bodyRecords: [],
    focusTasks: [],
    pomodoroRecords: [],
    settings: {},
  };
}

/* ---------------- 待办 ---------------- */

export function addTodo(
  data: IAppData,
  input: TodoInput,
  now?: string,
  reminders: ReminderInput[] = [],
): IAppData {
  const stamp = nowIso(now);
  const todo: ITodo = {
    id: newId(),
    title: input.title.trim(),
    dueDate: input.dueDate,
    category: input.category,
    done: false,
    createdAt: stamp,
    completedAt: null,
    // 新建时就能顺手挂一条提醒，省得建完再点一次
    reminders: reminders.map((r) => makeReminder(r, Date.parse(stamp))),
  };
  return { ...data, todos: [todo, ...data.todos] };
}

export function updateTodo(
  data: IAppData,
  id: string,
  patch: Partial<Pick<ITodo, 'title' | 'dueDate' | 'category'>>,
): IAppData {
  return {
    ...data,
    todos: data.todos.map((t) =>
      t.id === id
        ? {
            ...t,
            ...patch,
            ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
          }
        : t,
    ),
  };
}

export function toggleTodo(data: IAppData, id: string, now?: string): IAppData {
  const stamp = nowIso(now);
  return {
    ...data,
    todos: data.todos.map((t) =>
      t.id === id
        ? {
            ...t,
            done: !t.done,
            completedAt: t.done ? null : stamp,
            // 标记完成时，所有没响的提醒一起取消，避免做完还来吵
            reminders: !t.done ? [] : t.reminders,
          }
        : t,
    ),
  };
}

export function removeTodo(data: IAppData, id: string): IAppData {
  return { ...data, todos: data.todos.filter((t) => t.id !== id) };
}

/* ---------------- 待办提醒 ---------------- */

/** 给某条待办补一条提醒 */
export function addReminder(
  data: IAppData,
  todoId: string,
  input: ReminderInput,
  now?: string,
): IAppData {
  const at = Date.parse(nowIso(now));
  return {
    ...data,
    todos: data.todos.map((t) =>
      t.id === todoId
        ? { ...t, reminders: [...(t.reminders ?? []), makeReminder(input, at)] }
        : t,
    ),
  };
}

/**
 * 改提醒时间：旧实例直接换掉，新实例重新排期。
 * 不做「原地改 triggerAt」，这样不会出现新旧两条同时存在。
 */
export function replaceReminder(
  data: IAppData,
  todoId: string,
  reminderId: string,
  input: ReminderInput,
  now?: string,
): IAppData {
  const at = Date.parse(nowIso(now));
  return {
    ...data,
    todos: data.todos.map((t) =>
      t.id === todoId
        ? {
            ...t,
            reminders: (t.reminders ?? []).map((r) =>
              r.id === reminderId ? makeReminder(input, at) : r,
            ),
          }
        : t,
    ),
  };
}

export function removeReminder(data: IAppData, todoId: string, reminderId: string): IAppData {
  return {
    ...data,
    todos: data.todos.map((t) =>
      t.id === todoId
        ? { ...t, reminders: (t.reminders ?? []).filter((r) => r.id !== reminderId) }
        : t,
    ),
  };
}

export function clearReminders(data: IAppData, todoId: string): IAppData {
  return {
    ...data,
    todos: data.todos.map((t) => (t.id === todoId ? { ...t, reminders: [] } : t)),
  };
}

/** 通知上的「稍后提醒」 */
export function snoozeTodoReminder(
  data: IAppData,
  todoId: string,
  reminderId: string,
  now?: string,
): IAppData {
  const at = Date.parse(nowIso(now));
  return {
    ...data,
    todos: data.todos.map((t) =>
      t.id === todoId
        ? {
            ...t,
            reminders: (t.reminders ?? []).map((r) =>
              r.id === reminderId ? snoozeReminder(r, at) : r,
            ),
          }
        : t,
    ),
  };
}

/* ---------------- 课程 ---------------- */

export function findCourseAt(
  data: IAppData,
  weekday: ICourse['weekday'],
  period: ICourse['period'],
): ICourse | undefined {
  return data.courses.find((c) => c.weekday === weekday && c.period === period);
}

/** 同一格已有课程时覆盖它 */
export function upsertCourse(data: IAppData, input: CourseInput): IAppData {
  const existing = findCourseAt(data, input.weekday, input.period);
  if (existing) {
    return {
      ...data,
      courses: data.courses.map((c) =>
        c.id === existing.id ? { ...c, ...input, name: input.name.trim() } : c,
      ),
    };
  }
  const course: ICourse = {
    id: newId(),
    ...input,
    name: input.name.trim(),
  };
  return { ...data, courses: [...data.courses, course] };
}

export function removeCourse(data: IAppData, id: string): IAppData {
  return { ...data, courses: data.courses.filter((c) => c.id !== id) };
}

/* ---------------- 学习计划 ---------------- */

export function addStudyPlan(
  data: IAppData,
  input: StudyPlanInput,
  now?: string,
): IAppData {
  const plan: IStudyPlan = {
    id: newId(),
    date: input.date,
    content: input.content.trim(),
    minutes: input.minutes,
    done: false,
    createdAt: nowIso(now),
  };
  return { ...data, studyPlans: [plan, ...data.studyPlans] };
}

export function updateStudyPlan(
  data: IAppData,
  id: string,
  patch: Partial<Pick<IStudyPlan, 'content' | 'minutes' | 'done'>>,
): IAppData {
  return {
    ...data,
    studyPlans: data.studyPlans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  };
}

export function toggleStudyPlan(data: IAppData, id: string): IAppData {
  return {
    ...data,
    studyPlans: data.studyPlans.map((p) =>
      p.id === id ? { ...p, done: !p.done } : p,
    ),
  };
}

export function removeStudyPlan(data: IAppData, id: string): IAppData {
  return { ...data, studyPlans: data.studyPlans.filter((p) => p.id !== id) };
}

/* ---------------- 灵感记 ---------------- */

export function addNote(
  data: IAppData,
  content: string,
  category: NoteCategory,
  now?: string,
): IAppData {
  const note: INote = {
    id: newId(),
    content: content.trim(),
    category,
    createdAt: nowIso(now),
    updatedAt: null,
  };
  return { ...data, notes: [note, ...data.notes] };
}

export function updateNote(
  data: IAppData,
  id: string,
  patch: Partial<Pick<INote, 'content' | 'category'>>,
  now?: string,
): IAppData {
  return {
    ...data,
    notes: data.notes.map((n) =>
      n.id === id
        ? {
            ...n,
            ...patch,
            ...(patch.content !== undefined ? { content: patch.content.trim() } : {}),
            updatedAt: nowIso(now),
          }
        : n,
    ),
  };
}

export function removeNote(data: IAppData, id: string): IAppData {
  return { ...data, notes: data.notes.filter((n) => n.id !== id) };
}

/* ---------------- 记账 ---------------- */

export function addLedgerEntry(data: IAppData, input: LedgerInput): IAppData {
  const entry: ILedgerEntry = { id: newId(), ...input };
  return { ...data, ledger: [entry, ...data.ledger] };
}

export function updateLedgerEntry(
  data: IAppData,
  id: string,
  patch: Partial<Omit<ILedgerEntry, 'id'>>,
): IAppData {
  return {
    ...data,
    ledger: data.ledger.map((e) => (e.id === id ? { ...e, ...patch } : e)),
  };
}

export function removeLedgerEntry(data: IAppData, id: string): IAppData {
  return { ...data, ledger: data.ledger.filter((e) => e.id !== id) };
}

/* ---------------- 饮食 ---------------- */

export function addMeal(data: IAppData, input: MealInput): IAppData {
  const meal: IMeal = { id: newId(), ...input };
  return { ...data, meals: [meal, ...data.meals] };
}

export function updateMeal(
  data: IAppData,
  id: string,
  patch: Partial<Pick<IMeal, 'kcal' | 'grams'>>,
): IAppData {
  return {
    ...data,
    meals: data.meals.map((m) => (m.id === id ? { ...m, ...patch } : m)),
  };
}

export function removeMeal(data: IAppData, id: string): IAppData {
  return { ...data, meals: data.meals.filter((m) => m.id !== id) };
}

/* ---------------- 习惯 ---------------- */

export function addHabit(data: IAppData, name: string, now?: string): IAppData {
  const habit: IHabit = {
    id: newId(),
    name: name.trim(),
    createdAt: nowIso(now),
    checkins: [],
  };
  return { ...data, habits: [...data.habits, habit] };
}

export function toggleHabitCheckin(data: IAppData, habitId: string, date: string): IAppData {
  return {
    ...data,
    habits: data.habits.map((h) => {
      if (h.id !== habitId) return h;
      const has = h.checkins.includes(date);
      return {
        ...h,
        checkins: has
          ? h.checkins.filter((d) => d !== date)
          : [...h.checkins, date].sort(),
      };
    }),
  };
}

export function removeHabit(data: IAppData, id: string): IAppData {
  return { ...data, habits: data.habits.filter((h) => h.id !== id) };
}

/* ---------------- 身体 ---------------- */

/** 同一天已有记录则覆盖，保留原 id */
export function upsertBodyRecord(data: IAppData, input: BodyInput): IAppData {
  const existing = data.bodyRecords.find((r) => r.date === input.date);
  if (existing) {
    const next: IBodyRecord = { ...existing, ...input };
    return {
      ...data,
      bodyRecords: data.bodyRecords.map((r) => (r.id === existing.id ? next : r)),
    };
  }
  const record: IBodyRecord = { id: newId(), ...input };
  return { ...data, bodyRecords: [record, ...data.bodyRecords] };
}

export function removeBodyRecord(data: IAppData, id: string): IAppData {
  return { ...data, bodyRecords: data.bodyRecords.filter((r) => r.id !== id) };
}

/* ---------------- 陪伴学习 / 番茄钟 ---------------- */

export function addFocusTask(
  data: IAppData,
  input: { title: string; estimate: number },
  now?: string,
): IAppData {
  const task: IFocusTask = {
    id: newId(),
    title: input.title.trim(),
    estimate: Math.max(1, Math.round(input.estimate)),
    done: false,
    createdAt: nowIso(now),
    completedAt: null,
  };
  return { ...data, focusTasks: [...data.focusTasks, task] };
}

export function toggleFocusTask(data: IAppData, id: string, now?: string): IAppData {
  const stamp = nowIso(now);
  return {
    ...data,
    focusTasks: data.focusTasks.map((task) =>
      task.id === id
        ? { ...task, done: !task.done, completedAt: task.done ? null : stamp }
        : task,
    ),
  };
}

export function removeFocusTask(data: IAppData, id: string): IAppData {
  return { ...data, focusTasks: data.focusTasks.filter((task) => task.id !== id) };
}

/** 只有完整走完一个专注番茄才调用它；中途放弃不记 */
export function addPomodoroRecord(
  data: IAppData,
  input: { taskId: string | null; taskTitle: string; minutes: number },
  now?: string,
): IAppData {
  const record: IPomodoroRecord = {
    id: newId(),
    taskId: input.taskId,
    taskTitle: input.taskTitle,
    minutes: input.minutes,
    completedAt: nowIso(now),
  };
  return { ...data, pomodoroRecords: [record, ...data.pomodoroRecords] };
}
