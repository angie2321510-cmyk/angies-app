# Angie 的 APP — 开发计划（第一版）



| 项目   | 内容                                                                             |
| ---- | ------------------------------------------------------------------------------ |
| 依据文档 | `PRD.md` v1.0（2026-12-03）                                                      |
| 计划版本 | v1.0                                                                           |
| 目标   | 按 PRD 交付一个可在本机浏览器完整使用的本地应用                                                     |
| 技术栈  | React + Vite + TypeScript + Tailwind CSS + shadcn/ui + react-router + Recharts |
| 工程目录 | `C:\Users\ll_36\Doubao\chats\2026-12-03\new-chat\angie-app`                    |
| 数据存储 | 浏览器 localStorage，单键 `angie-app:v1`                                             |



***

## 0. 全局约定（开工前锁定，不中途改）

### 0.1 命名与目录



* 页面组件放 `src/pages/`，页面私有的子组件放 `src/pages/<模块>/components/`。

* 通用组件放 `src/components/common/`，布局放 `src/components/layout/`。

* 业务逻辑（日期、格式化、选择器）一律放 `src/lib/` 与 `src/store/`，**不写进 JSX**。

* 单个 `.tsx` 文件超过 200 行必须拆子组件。

### 0.2 三条硬约束（每条都会在验收时被检查）



1. **不放假数据**：所有列表首屏为空，显示引导性空状态。食物库是产品内容，不算假数据。

2. **不留空按钮**：每个按钮必须绑定真实逻辑；做不了的功能宁可不放按钮。

3. **所有路径带 base 前缀**：静态资源、站内跳转、路由 basename 全部走构建注入的基址变量，禁止写死 `/`。

### 0.3 日期口径（全项目唯一实现）



* 日期一律用本地日期字符串 `YYYY-MM-DD`，**禁止用&#x20;**`toISOString()`**&#x20;取日期**（会因 UTC 偏移差一天）。

* 周范围：周一 00:00 至周日 23:59。

* 「今天」在页面加载时计算一次并缓存到上下文，跨零点刷新后自动更新。



***

## 1. 阶段总览



| 阶段  | 内容        | 交付物         | 完成标志              | 复杂度 |
| --- | --------- | ----------- | ----------------- | --- |
| P0  | 工程初始化     | 可跑的空白骨架     | 9 条路由都能打开，导航能切    | S   |
| P1  | 数据层       | 类型、存储、派生计算  | 控制台写入一条数据能存活刷新    | M   |
| P2  | 通用组件与视觉落地 | 布局、通用件、主题变量 | 任一页面套上外壳视觉统一      | M   |
| P3  | 待办        | 完整可用模块      | PRD 验收 D1–D7 全过   | M   |
| P4  | 课程与计划     | 周课表 + 月历计划  | 验收 E1–E6 全过       | L   |
| P5  | 灵感记       | 记录与检索       | 验收 F1–F5 全过       | S   |
| P6  | 记账        | 收支与汇总       | 验收 G1–G6 全过       | M   |
| P7  | 饮食        | 食物库与热量      | 验收 H1–H8 全过       | L   |
| P8  | 习惯        | 打卡与连续天数     | 验收 I1–I6 全过       | S   |
| P9  | 身体        | 体重围度与趋势     | 验收 J1–J6 全过       | M   |
| P10 | 首页        | 全景汇总        | 验收 C1–C9 全过       | L   |
| P11 | 设置与备份     | 导出、导入       | 验收 K1–K4 全过       | S   |
| P12 | 自检与交付     | 静态检查 + 白屏检查 | 验收 A、B、L 全过，服务已启动 | S   |

**里程碑**



* **M1（P0–P2 完成）**：能跑的空壳，视觉方向已落地，可以给用户看一眼确认调性。

* **M2（P3–P9 完成）**：七个模块各自可独立使用，数据已能沉淀。

* **M3（P10–P11 完成）**：首页把所有模块串起来，备份可用。

* **M4（P12 完成）**：交付。



***

## 2. 数据层设计（P1 详细）

### 2.1 类型定义（`src/lib/types.ts`）



```
export type ID = string;

export type TodoCategory = '作业' | '竞赛' | '雅思' | '实习投递' | '其他';

export interface Todo {

&#x20; id: ID;

&#x20; title: string;

&#x20; dueDate: string | null;        // YYYY-MM-DD，null 表示无截止

&#x20; category: TodoCategory;

&#x20; done: boolean;

&#x20; createdAt: string;             // ISO 时间戳

&#x20; completedAt: string | null;

}

export interface Course {

&#x20; id: ID;

&#x20; weekday: 1 | 2 | 3 | 4 | 5 | 6 | 7;   // 1=周一

&#x20; period: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

&#x20; name: string;

&#x20; location: string;

&#x20; color: string;                 // 6 种预设色之一

}

export interface StudyPlan {

&#x20; id: ID;

&#x20; date: string;                  // YYYY-MM-DD

&#x20; content: string;

&#x20; minutes: number | null;

&#x20; done: boolean;

&#x20; createdAt: string;

}

export type NoteCategory = '论文 idea' | '自媒体选题' | '未分类';

export interface Note {

&#x20; id: ID;

&#x20; content: string;

&#x20; category: NoteCategory;

&#x20; createdAt: string;

&#x20; updatedAt: string | null;

}

export type LedgerType = '支出' | '收入';

export type ExpenseCategory = '吃饭' | '交通' | '学习' | '购物' | '娱乐' | '其他';

export type IncomeCategory = '兼职' | '生活费' | '其他';

export interface LedgerEntry {

&#x20; id: ID;

&#x20; type: LedgerType;

&#x20; amount: number;                // 元，两位小数

&#x20; category: ExpenseCategory | IncomeCategory;

&#x20; note: string;

&#x20; date: string;                  // YYYY-MM-DD

}

export type MealSlot = '早餐' | '午餐' | '晚餐' | '加餐';

export interface Meal {

&#x20; id: ID;

&#x20; name: string;

&#x20; kcal: number;                  // 本次实际摄入，非每 100 克

&#x20; grams: number | null;          // 手动录入时为 null

&#x20; slot: MealSlot;

&#x20; date: string;

&#x20; source: 'db' | 'manual';

}

export interface Habit {

&#x20; id: ID;

&#x20; name: string;

&#x20; createdAt: string;

&#x20; checkins: string\[];            // YYYY-MM-DD 列表

}

export interface BodyRecord {

&#x20; id: ID;

&#x20; date: string;                  // 一天一条

&#x20; weight: number;                // 斤，1 位小数

&#x20; waist: number | null;

&#x20; hip: number | null;

&#x20; thigh: number | null;

&#x20; arm: number | null;

}

export interface AppData {

&#x20; version: 1;

&#x20; todos: Todo\[];

&#x20; courses: Course\[];

&#x20; studyPlans: StudyPlan\[];

&#x20; notes: Note\[];

&#x20; ledger: LedgerEntry\[];

&#x20; meals: Meal\[];

&#x20; habits: Habit\[];

&#x20; bodyRecords: BodyRecord\[];

&#x20; settings: Record\<string, unknown>;

}
```

### 2.2 存储（`src/store/storage.ts`）



| 函数                 | 职责                            | 失败处理                     |
| ------------------ | ----------------------------- | ------------------------ |
| `loadData()`       | 读 `angie-app:v1`，解析并补齐缺失的数组字段 | 解析失败 → 返回空存档，同时写一条启动提示标记 |
| `saveData(d)`      | 整体序列化写回                       | 写入异常（超配额）→ 抛错，外层弹提示      |
| `exportJSON(d)`    | 生成带时间戳文件名并触发下载                | —                        |
| `importJSON(file)` | 读取文件 → 校验 → 返回 AppData        | 校验失败抛带原因的 Error，不改动现有数据  |

**导入校验规则**（任一不满足即拒绝）



1. 能被 `JSON.parse` 解析；

2. 顶层是对象且 `version` 为数字；

3. `todos / courses / studyPlans / notes / ledger / meals / habits / bodyRecords` 八个字段都是数组；

4. 抽查每类第一条记录的必填字段存在且类型正确。

### 2.3 状态管理（`src/store/AppDataContext.tsx`）



* 一个 Context 持有整个 `AppData`，用 `useReducer` 管理。

* 对外暴露 `{ data, today }` 与分组好的 action 对象：`todos.add/update/remove/toggle`、`courses.upsert/remove`、`studyPlans.*`、`notes.*`、`ledger.*`、`meals.*`、`habits.toggleCheckin/add/remove`、`body.upsert/remove`。

* **持久化方式**：`useEffect` 监听 `data` 变化 → 调 `saveData`。任何一次 dispatch 都会在同一轮提交后落盘，无需手动保存。

### 2.4 派生计算（`src/store/selectors.ts`）



| 函数                                 | 输入   | 输出                                           | 对应 PRD |
| ---------------------------------- | ---- | -------------------------------------------- | ------ |
| `groupTodos(todos, today)`         | 待办列表 | `{ overdue, today, week, later }`            | 4.1    |
| `countTodayTodo(todos, today)`     | 待办列表 | `{ done, total }`                            | 3.1    |
| `periodTime(n)`                    | 节次   | `{ start: '08:00', end: '08:45', startMin }` | 4.2.1  |
| `buildTodayTimeline(data, today)`  | 全部数据 | 排序后的时间线条目数组                                  | 3.2    |
| `sumMeals(meals, date)`            | 饮食列表 | 当天已摄入大卡（四舍五入整数）                              | 4.5    |
| `last7DaysKcal(meals, today)`      | 饮食列表 | 7 个 `{ date, kcal }`                         | 4.5    |
| `ledgerSummary(ledger, range)`     | 账单   | `{ income, expense, balance }`               | 4.4    |
| `categoryBreakdown(ledger, range)` | 账单   | 支出分类 `{ category, amount, ratio }[]` 降序      | 4.4    |
| `habitStreak(habit, today)`        | 习惯   | 连续天数                                         | 4.6    |
| `bodyStats(records, today)`        | 记录   | `{ current, gapToTarget, weekDelta }`        | 4.7    |



***

## 3. 文件清单与拆解



```
angie-app/

├─ spark.json                      # dev.port 与起服务端口必须一致

├─ src/

│  ├─ main.tsx

│  ├─ App.tsx                      # 路由表 + Provider

│  ├─ index.css                    # Tailwind + 主题变量

│  ├─ lib/

│  │  ├─ types.ts                  # 2.1 的全部类型

│  │  ├─ date.ts                   # toDateStr / addDays / startOfWeek / diffDays / relativeTime

│  │  ├─ format.ts                 # 金额、斤、千卡、百分比格式化

│  │  ├─ id.ts                     # crypto.randomUUID 封装

│  │  └─ food-db.ts                # 内置食物库（P7 填充）

│  ├─ store/

│  │  ├─ storage.ts

│  │  ├─ AppDataContext.tsx

│  │  └─ selectors.ts

│  ├─ components/

│  │  ├─ layout/

│  │  │  ├─ AppShell.tsx           # 左栏 + 内容区，窄屏转顶栏

│  │  │  └─ SideNav.tsx            # 8 项 + 设置，选中态

│  │  ├─ common/

│  │  │  ├─ PageHeader.tsx

│  │  │  ├─ EmptyState.tsx

│  │  │  ├─ ConfirmDialog.tsx

│  │  │  ├─ StatCard.tsx

│  │  │  ├─ SectionCard.tsx

│  │  │  └─ Toast.tsx

│  │  ├─ charts/

│  │  │  ├─ KcalBar.tsx            # 今日热量双刻度进度条（纯 CSS）

│  │  │  ├─ WeekKcalChart.tsx      # 近 7 天柱状图（Recharts）

│  │  │  ├─ WeightChart.tsx        # 30 天折线（Recharts）

│  │  │  └─ CategoryBars.tsx       # 支出分类横条（纯 CSS）

│  │  └─ ui/                       # 脚手架自带 shadcn 组件，不逐个重写

│  └─ pages/

│     ├─ Dashboard.tsx

│     ├─ Todo.tsx

│     ├─ todo/TodoForm.tsx / TodoRow.tsx / TodoGroup.tsx

│     ├─ Schedule.tsx

│     ├─ schedule/WeekGrid.tsx / CourseDialog.tsx / PlanCalendar.tsx / PlanList.tsx

│     ├─ Notes.tsx

│     ├─ notes/NoteComposer.tsx / NoteCard.tsx

│     ├─ Ledger.tsx

│     ├─ ledger/EntryForm.tsx / DayGroup.tsx

│     ├─ Diet.tsx

│     ├─ diet/FoodSearch.tsx / MealGroup.tsx

│     ├─ Habits.tsx

│     ├─ habits/HabitCard.tsx

│     ├─ Body.tsx

│     ├─ body/BodyForm.tsx / BodyHistory.tsx

│     └─ Settings.tsx
```



***

## 4. 分阶段执行步骤

### P0 工程初始化（复杂度 S）



1. `cd C:\Users\ll_36\Doubao\chats\2026-12-03\new-chat` → 执行脚手架初始化，工程名 `angie-app`。目录必须事先不存在。

2. 读一次路由注册文件与主题变量文件，其余模板文件按约定不逐个打开。

3. 注册 9 条路由：`/`、`/todo`、`/schedule`、`/notes`、`/ledger`、`/diet`、`/habits`、`/body`、`/settings`。

4. 每个页面先只放一个标题占位。

**完成标志**：起 dev server，9 条路由逐个点开都不白屏。



***

### P1 数据层（复杂度 M）



1. 写 `types.ts`（照 2.1 原样）。

2. 写 `date.ts`：`toDateStr`、`addDays`、`startOfWeek`、`endOfWeek`、`diffDays`、`relativeTime`、`isSameDate`。

3. 写 `format.ts`：`fmtMoney`（保留两位、千分位）、`fmtWeight`（1 位小数 + 斤）、`fmtKcal`（整数 + 千卡）、`fmtPercent`。

4. 写 `storage.ts`：`loadData / saveData / exportJSON / importJSON`，含 2.2 的四条校验。

5. 写 `AppDataContext.tsx`：reducer + 全部 action + 持久化 effect + `today` 状态。

6. 写 `selectors.ts`（先实现 `groupTodos`、`periodTime`、`sumMeals`、`habitStreak`，其余随对应模块补）。

7. 在 `App.tsx` 套上 Provider。

**完成标志**：临时在控制台调用 `todos.add` 加一条、刷新页面、该条仍在。这一步验证的是持久化链路，与 UI 无关。



***

### P2 通用组件与视觉落地（复杂度 M）



1. 读视觉方向规范文档，定四槽位配色，然后**改主题变量文件里的语义色值**，不另起变量。

* 主色：低饱和松绿；中性底：浅米白；正文：近黑；强调：琥珀（用于逾期与超量警示）。

1. 写 `AppShell + SideNav`：左侧固定 200px，内容区独立滚动；`max-width: 900px` 以下侧栏折叠为顶部横条，横向可滑动。

2. 写 `PageHeader`、`SectionCard`、`StatCard`、`EmptyState`、`ConfirmDialog`、`Toast`。

3. 验证导航选中态：从配置数组读路径，不硬编码字符串。

**完成标志**：任选一个空页面，套上外壳后间距、圆角、边框、字号层级与其他页面一致。



***

### P3 待办（复杂度 M）



1. `TodoForm`：单行输入 + 日期（原生 `input[type=date]`）+ 类别下拉 + 添加按钮 + 回车提交。

2. `groupTodos` 接入：逾期 / 今天 / 本周 / 以后 四组，空组不渲染。

3. `TodoRow`：勾选圆 → 完成后划掉 + 动效 200ms；悬停显示编辑、删除；点击标题展开行内编辑（标题 / 日期 / 类别）。

4. 页签：未完成（带数量）/ 已完成；类别筛选 chips。

5. 逾期显示「逾期 N 天」，今天显示「今天」，两者用强调色。

6. 删除走 `ConfirmDialog`。

**完成标志**：PRD 验收 D1–D7 逐条通过。



***

### P4 课程与计划（复杂度 L）

**页签一：周课表**



1. `WeekGrid`：7 列 × 8 行；行首显示「第 N 节」与时间（`periodTime`）。

2. 空格点击 → `CourseDialog`（课程名 / 地点 / 6 色选 1）；已有课点击 → 同一弹窗带删除按钮。

3. 同格已有课程时，保存前弹「该节已有课程，是否替换」。

4. 单元格用课程颜色做浅底 + 左侧色条，课程名截断一行。

**页签二：学习计划**



1. `PlanCalendar`：手写月历网格（不引日历库），支持上月 / 下月 / 回本月。

2. 有计划的日期下方小圆点；今天有底色。

3. 点日期 → 下方 `PlanList` 显示当天条目；默认选中今天。

4. 添加：内容 + 预计时长（分钟，可空）；可勾完成、可编辑、可删。

**完成标志**：PRD 验收 E1–E6 逐条通过。



***

### P5 灵感记（复杂度 S）



1. `NoteComposer`：多行输入 + 类别选择 + 保存。

2. 搜索框（对 content 做 `includes` 匹配，输入即时过滤）+ 类别筛选。

3. `NoteCard`：两列栅格，显示内容、类别标签、相对时间；点击展开就地编辑；悬停删除。

4. 空状态：没有任何记录时给引导文案。

**完成标志**：PRD 验收 F1–F5 逐条通过。



***

### P6 记账（复杂度 M）



1. `EntryForm`：类型切换（支出 / 收入）→ 金额输入（数字键盘、只允许正数）→ 分类 chips（随类型切换两套分类）→ 备注 → 日期（默认今天）→ 保存。

2. 顶部三数：收入、支出、结余（`ledgerSummary`）。

3. 列表按日期倒序 + 按天分组，组内显示条目，组尾显示当天小计。

4. 范围切换：本月 / 上月 / 全部。

5. 右侧 `CategoryBars`：本月支出分类降序，显示类别、金额、占比，长度为占比。

6. 条目可编辑、删除（确认弹窗）。

**完成标志**：PRD 验收 G1–G6 逐条通过。



***

### P7 饮食（复杂度 L）



1. `food-db.ts`：先写 60 条高频食物跑通链路（主食、荤菜、素菜、早餐、外卖、零食、饮品、水果、乳制品），链路稳定后再补到 250 条左右。

2. `FoodSearch`：输入即过滤，列表显示「名称・每 100 克 N 千卡」；选中后填克数，实时显示计算结果。

3. 手动模式：直接填食物名 + 总大卡。

4. 选餐次（早 / 午 / 晚 / 加餐）→ 加入。

5. `KcalBar`：量程固定 1800 千卡，1200 与 1450 各一道刻度线并带标签；超出 1450 变警示色；文案三态（低于 1200 / 区间内 / 超出 N）。

6. 今日记录按四餐分组，每条可改克数（重算大卡）、可删。

7. `WeekKcalChart`：近 7 天柱状图 + 1450 参考线。

**完成标志**：PRD 验收 H1–H8 逐条通过；食物库条数 ≥ 200。



***

### P8 习惯（复杂度 S）



1. 新建：输入名称 → 立即创建。

2. `HabitCard`：名称、今日打卡大圆钮（实心 / 空心）、「连续 N 天」、最近 14 天点阵。

3. `habitStreak`：今天已打卡则从今天往前数；今天未打卡则从昨天往前数；断一天即停。

4. 顶部「今日 x / 总数」。

5. 删除习惯（确认弹窗，历史随之删除）。

6. 无习惯时给引导空状态。

**完成标志**：PRD 验收 I1–I6 逐条通过。



***

### P9 身体（复杂度 M）



1. `BodyForm`：日期（默认今天）+ 体重（必填，1 位小数）+ 四个围度（选填）。

2. 同日已有记录 → 弹「今天已有一条，是否覆盖」，确认后替换。

3. 顶部三数：当前体重、距 105 斤差值、近 7 天变化。

4. `WeightChart`：30 天折线 + 105 参考线；不足 2 个点时显示提示而不是空图。

5. `BodyHistory`：倒序列表，显示日期、体重、已填围度；可删。

**完成标志**：PRD 验收 J1–J6 逐条通过。



***

### P10 首页（复杂度 L，必须在 P3–P9 之后）



1. 顶部日期行 + 四个 `StatCard`，各自接对应 selector，整卡可点跳转。

2. `buildTodayTimeline`：合并三类数据 → 排序（逾期置顶，其余按时间升序）→ 渲染。

3. 快速备忘：输入框 + 回车提交 → `notes.add`（类别「未分类」）→ 清空 + Toast；下方最近 3 条。

4. 体重小卡：当前体重 + 近 7 天迷你折线（复用 `WeightChart` 的精简模式）。

5. 本周收支条 + 本月支出分类前 5。

6. 全空时每个区块显示各自的引导文案，不留空白。

**完成标志**：PRD 验收 C1–C9 逐条通过，且各模块改动后回首页数字即时同步。



***

### P11 设置与备份（复杂度 S）



1. 设置页只放两块：数据备份、关于数据存放位置的一句说明。

2. 导出：`exportJSON` → 下载 `angie-backup-YYYYMMDD-HHmm.json`。

3. 导入：选文件 → `importJSON` 校验 → 覆盖确认 → 替换 + 刷新页面。

4. 校验失败：Toast 显示具体原因（不是合法 JSON / 结构不完整），现有数据保持不变。

**完成标志**：PRD 验收 K1–K4 逐条通过。



***

### P12 自检与交付（复杂度 S）



1. 跑一次项目静态检查（含类型检查），要求 **0 error**。有错一次性读完、按文件归类一次改完，再跑第二次。

2. 搜一遍裸根路径：`fetch('/`、`src="/`、`url('/`、以及路由 basename 是否走了注入变量。这条静态检查查不出但上线必 404。

3. 浏览器打开首页一次，看是否白屏；白屏就看控制台定位原因，改完再看一次。

4. 起本地服务：端口在 20000–39999 之间随机挑一个，`spark.json` 的 `dev.port` 同步改成同一个值，命令与配置必须一致。

5. 按 PRD 第 9 章把 A–L 全组走一遍，记录未通过项并修掉。

6. 交付：给出访问地址、讲清做了哪些页面、数据存在当前浏览器（换设备 / 换浏览器不共享）、未实现项。

**完成标志**：静态检查 0 error、首页不白屏、验收表全绿、服务保持运行。



***

## 5. 关键实现细节（容易写错的地方）

### 5.1 本地日期



```
export const toDateStr = (d: Date = new Date()) =>

&#x20; \`\${d.getFullYear()}-\${String(d.getMonth() + 1).padStart(2, '0')}-\${String(d.getDate()).padStart(2, '0')}\`;
```

**不要**用 `d.toISOString().slice(0, 10)`，北京时间 0–8 点会算成前一天。

### 5.2 本周范围（周一起）



```
export const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

export const endOfWeek = (d: Date) => addDays(startOfWeek(d), 6);
```

`getDay()` 周日是 0，必须用 `(getDay()+6)%7` 换算成「周一为 0」。

### 5.3 逾期天数



```
const overdueDays = diffDays(dueDate, today); // dueDate < today 时为正数
```

### 5.4 节次时间



```
const periodTime = (n: number) => {

&#x20; const startMin = 8 \* 60 + (n - 1) \* 55;   // 45 分钟课 + 10 分钟课间

&#x20; return { startMin, start: fmtHM(startMin), end: fmtHM(startMin + 45) };

};
```

### 5.5 连续天数



```
function habitStreak(checkins: string\[], today: string) {

&#x20; const set = new Set(checkins);

&#x20; let cursor = set.has(today) ? today : addDaysStr(today, -1);

&#x20; let n = 0;

&#x20; while (set.has(cursor)) { n++; cursor = addDaysStr(cursor, -1); }

&#x20; return n;

}
```

### 5.6 热量双刻度

量程固定 1800 千卡，1200 → 66.7%，1450 → 80.6%。已摄入超过 1800 时进度条满格并保持警示色。这样两道刻度的位置永远稳定，用户可以形成肌肉记忆。

### 5.7 同日体重覆盖



```
const existing = records.find(r => r.date === form.date);

if (existing && !confirmed) return openConfirm('今天已有一条，是否覆盖');

// 确认后：existing.id 保留，字段整体替换
```

### 5.8 首页时间线排序



1. 逾期待办排最前（内部按逾期天数降序）；

2. 其余按时间升序：课程用 `periodTime(period).startMin`，学习计划按添加顺序排在当天课程之后，今天到期的待办排在最后（无具体时刻）；

3. 已完成的今日待办不进时间线。

### 5.9 持久化时机

`useEffect(() => saveData(data), [data])`。不要在每个 action 里手写 `saveData`，容易漏；也不要加防抖，数据量小、立即落盘更符合 PRD 的「不能丢失」。

### 5.10 存档损坏兜底

`loadData` 解析失败时返回空存档并置一个内存标记，页面上给一次轻提示「本地数据读取失败，已从空白开始」，避免用户以为数据无故消失。



***

## 6. 阶段与验收对照



| PRD 验收组 | 覆盖阶段                |
| ------- | ------------------- |
| A 导航与框架 | P0、P2、P12           |
| B 持久化   | P1、P12              |
| C 首页    | P10                 |
| D 待办    | P3                  |
| E 课程与计划 | P4                  |
| F 灵感记   | P5                  |
| G 记账    | P6                  |
| H 饮食    | P7                  |
| I 习惯    | P8                  |
| J 身体    | P9                  |
| K 备份与恢复 | P11                 |
| L 通用质量  | P12（逐页顺手核对，最后统一过一遍） |



***

## 7. 风险与对策



| 风险                             | 影响            | 对策                                              |
| ------------------------------ | ------------- | ----------------------------------------------- |
| 食物库数据量写太久，拖慢整个节奏               | 交付延后          | 先 60 条跑通链路，链路稳定后集中补到 250 条                      |
| Recharts 与 Tailwind 版本适配摩擦     | 图表不渲染         | 图表只是两块，先各做一个最小可跑版本，跑通再调样式；实在不行退化为手写 SVG         |
| 日期跨时区、跨零点出错                    | 分组和时间线全乱      | 全项目只用 `toDateStr`，禁止 `toISOString`；「今天」由上下文统一提供 |
| 单文件膨胀到几百行                      | 后续改动成本高       | 超过 200 行就拆，表格、弹窗、列表项各自成文件                       |
| 首页依赖全部模块，最后才发现某个 selector 口径不对 | 返工            | P1 阶段先把 selector 签名定死，各模块做完立刻用真实数据验一次           |
| 忘记 base 前缀                     | 本地正常、上线整片 404 | P12 统一搜一遍，路由与资源统一走注入变量                          |
| 范围蔓延（顺手加功能）                    | 交付延后、半截功能     | 严格按 PRD 第 8 章「不做清单」执行，想到的新功能记下来放到第二版            |



***

## 8. 本计划不做的事



* 不写单元测试（第一版以 PRD 第 9 章的手工逐条验收为准）。

* 不做 CI、不做构建产物优化、不做性能剖析。

* 不做设计稿、不写组件库文档，视觉方向直接落进主题变量。

* 不发布、不部署（用户第一版只在本机跑）。

* 不预留多语言、不做数据结构迁移代码（只留 `version` 字段）。