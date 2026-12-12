// EXPORTS: ITodo, TodoCategory, TodoInput, RepeatRule, ReminderStatus, IReminder, ReminderInput,
// ICourse, CourseColor, IStudyPlan, INote, NoteCategory,
// LedgerType, ExpenseCategory, IncomeCategory, ILedgerEntry, MealSlot, IMeal, IHabit, IBodyRecord,
// IFocusTask, PomodoroDurations, DEFAULT_POMODORO, IPomodoroRecord, IAppData

export type ID = string;

/* ---------------- 待办 ---------------- */

/**
 * 待办分类：默认给一套常用的；用户能在页面上自己增删改，
 * 所以只约束成字符串，不再固定成几个字面量。
 */
export type TodoCategory = string;

export const TODO_CATEGORIES: string[] = [
  '作业',
  '竞赛',
  '雅思',
  '实习投递',
  '其他',
];

/**
 * 重复规则。weekdays 用 1..7（周一为 1），month 用 1..12。
 * 只描述"下一次什么时候"，不含结束条件——待办一完成，提醒就整体取消。
 */
export type RepeatRule =
  | { type: 'none' }
  | { type: 'daily' }
  | { type: 'weekly'; weekdays: number[] }
  | { type: 'monthly'; day: number }
  | { type: 'yearly'; month: number; day: number };

/** 一条提醒实例的状态；scheduled 与 snoozed 才会响 */
export type ReminderStatus =
  | 'scheduled'
  | 'fired'
  | 'dismissed'
  | 'snoozed'
  | 'missed'
  | 'cancelled';

export interface IReminder {
  id: ID;
  /** UTC 毫秒。提前量已经算进去了：这是真正响铃的时刻 */
  triggerAt: number;
  repeat: RepeatRule;
  /** 提前量（分钟）：0 / 5 / 30 / 60 / 1440；只用于回推"原定几点" */
  offsetMinutes: number;
  channel: 'local';
  status: ReminderStatus;
  createdAt: number;
  /** 最近一次真正响过的时刻，重复提醒靠它显示"上次响过" */
  firedAt: number | null;
  /** 仅 snoozed 时有值 */
  snoozeUntil: number | null;
  /** 最近一次被判定为错过的时刻；统计"你有 N 条错过"用 */
  missedAt: number | null;
}

export interface ReminderInput {
  /** 期望响铃的基准时间（UTC 毫秒），提前量会从这个时间往前减 */
  baseAt: number;
  repeat?: RepeatRule;
  offsetMinutes?: number;
  channel?: 'local';
}

export interface ITodo {
  id: ID;
  title: string;
  dueDate: string | null;
  category: TodoCategory;
  done: boolean;
  createdAt: string;
  completedAt: string | null;
  /** 0~N 条提醒；老待办没有这个字段，读取时补成空数组 */
  reminders?: IReminder[];
}

export interface TodoInput {
  title: string;
  dueDate: string | null;
  category: TodoCategory;
}

/* ---------------- 课程 ---------------- */

export type CourseColor = 'pine' | 'sand' | 'clay' | 'slate' | 'moss' | 'plum';

export const COURSE_COLORS: CourseColor[] = [
  'pine',
  'sand',
  'clay',
  'slate',
  'moss',
  'plum',
];

export const COURSE_COLOR_HEX: Record<CourseColor, string> = {
  pine: '#5D8A72',
  sand: '#C9A87C',
  clay: '#B4846C',
  slate: '#7C93A0',
  moss: '#8FA37E',
  plum: '#A185A0',
};

export interface ICourse {
  id: ID;
  weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  period: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  name: string;
  location: string;
  color: CourseColor;
}

export interface CourseInput {
  weekday: ICourse['weekday'];
  period: ICourse['period'];
  name: string;
  location: string;
  color: CourseColor;
}

/* ---------------- 学习计划 ---------------- */

export interface IStudyPlan {
  id: ID;
  date: string;
  content: string;
  minutes: number | null;
  done: boolean;
  createdAt: string;
}

export interface StudyPlanInput {
  date: string;
  content: string;
  minutes: number | null;
}

/* ---------------- 灵感记 ---------------- */

/** 灵感分类：同样可以在页面上自己增删改 */
export type NoteCategory = string;

export const NOTE_CATEGORIES: string[] = [
  '论文 idea',
  '自媒体选题',
  '未分类',
];

export interface INote {
  id: ID;
  content: string;
  category: NoteCategory;
  createdAt: string;
  updatedAt: string | null;
}

/* ---------------- 记账 ---------------- */

export type LedgerType = '支出' | '收入';

export type ExpenseCategory = '吃饭' | '交通' | '学习' | '购物' | '娱乐' | '其他';

export type IncomeCategory = '兼职' | '生活费' | '其他';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  '吃饭',
  '交通',
  '学习',
  '购物',
  '娱乐',
  '其他',
];

export const INCOME_CATEGORIES: IncomeCategory[] = ['兼职', '生活费', '其他'];

export interface ILedgerEntry {
  id: ID;
  type: LedgerType;
  amount: number;
  category: ExpenseCategory | IncomeCategory;
  note: string;
  date: string;
}

export interface LedgerInput {
  type: LedgerType;
  amount: number;
  category: ExpenseCategory | IncomeCategory;
  note: string;
  date: string;
}

/* ---------------- 饮食 ---------------- */

export type MealSlot = '早餐' | '午餐' | '晚餐' | '加餐';

export const MEAL_SLOTS: MealSlot[] = ['早餐', '午餐', '晚餐', '加餐'];

export interface IMeal {
  id: ID;
  name: string;
  kcal: number;
  grams: number | null;
  slot: MealSlot;
  date: string;
  source: 'db' | 'manual';
}

export interface MealInput {
  name: string;
  kcal: number;
  grams: number | null;
  slot: MealSlot;
  date: string;
  source: 'db' | 'manual';
}

export interface IFoodItem {
  id: string;
  name: string;
  /** 每 100 克大卡 */
  kcalPer100g: number;
  group: string;
}

/* ---------------- 习惯 ---------------- */

export interface IHabit {
  id: ID;
  name: string;
  createdAt: string;
  checkins: string[];
}

/* ---------------- 身体 ---------------- */

export interface IBodyRecord {
  id: ID;
  date: string;
  weight: number;
  waist: number | null;
  hip: number | null;
  thigh: number | null;
  arm: number | null;
}

export interface BodyInput {
  date: string;
  weight: number;
  waist: number | null;
  hip: number | null;
  thigh: number | null;
  arm: number | null;
}

/* ---------------- 陪伴学习 / 番茄钟 ---------------- */

export interface IFocusTask {
  id: ID;
  title: string;
  /** 预计要吃几个番茄 */
  estimate: number;
  done: boolean;
  createdAt: string;
  completedAt: string | null;
}

export interface PomodoroDurations {
  focus: number;
  short: number;
  long: number;
}

export const DEFAULT_POMODORO: PomodoroDurations = { focus: 25, short: 5, long: 15 };

export interface IPomodoroRecord {
  id: ID;
  /** 关联的学习任务，没选任务时为 null */
  taskId: string | null;
  /** 冗余存标题：任务删了记录也还看得懂 */
  taskTitle: string;
  /** 本次专注的分钟数（按当时的设置） */
  minutes: number;
  completedAt: string;
}

/* ---------------- 存档 ---------------- */

export interface IAppData {
  version: 1;
  todos: ITodo[];
  courses: ICourse[];
  studyPlans: IStudyPlan[];
  notes: INote[];
  ledger: ILedgerEntry[];
  meals: IMeal[];
  habits: IHabit[];
  bodyRecords: IBodyRecord[];
  focusTasks: IFocusTask[];
  pomodoroRecords: IPomodoroRecord[];
  settings: Record<string, unknown>;
}
