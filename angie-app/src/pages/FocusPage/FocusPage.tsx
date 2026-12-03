import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Plus, RotateCcw, Square } from 'lucide-react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { addFocusTask, addPomodoroRecord, removeFocusTask, toggleFocusTask } from '@/store/mutations';
import { DEFAULT_POMODORO } from '@/lib/types';
import type { PomodoroDurations } from '@/lib/types';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import StatCard from '@/components/common/StatCard';
import EmptyState from '@/components/common/EmptyState';
import ThreePane from '@/components/shell/ThreePane';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar } from '@/components/ui/calendar';
import TimerRing from '@/pages/FocusPage/components/TimerRing';
import FocusTaskRow from '@/pages/FocusPage/components/FocusTaskRow';
import ShinchanCompanion from '@/pages/FocusPage/components/ShinchanCompanion';
import type { ShinchanState } from '@/pages/FocusPage/components/shinchan-assets';
import { cn } from '@/lib/utils';

type Mode = 'focus' | 'short' | 'long';

const MODE_LABEL: Record<Mode, string> = {
  focus: '专注',
  short: '短休息',
  long: '长休息',
};

const MODE_ORDER: Mode[] = ['focus', 'short', 'long'];

function clampMinutes(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(180, Math.max(1, Math.round(value)));
}

/** 时长存在 data.settings.focus 里，跟着账号走 */
function readDurations(settings: Record<string, unknown>): PomodoroDurations {
  const raw = settings.focus as Partial<PomodoroDurations> | undefined;
  return {
    focus: clampMinutes(Number(raw?.focus), DEFAULT_POMODORO.focus),
    short: clampMinutes(Number(raw?.short), DEFAULT_POMODORO.short),
    long: clampMinutes(Number(raw?.long), DEFAULT_POMODORO.long),
  };
}

function fmtClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '--:--';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** 分钟 → “1 小时 20 分” */
function fmtMinutes(minutes: number): string {
  if (minutes <= 0) return '0 分钟';
  if (minutes < 60) return `${minutes} 分钟`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} 小时` : `${h} 小时 ${m} 分`;
}

function dateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 连续打卡天数：今天还没打就从昨天往回数，断了就停 */
function countStreak(days: Set<string>, today: string): number {
  const cursor = new Date(`${today}T00:00:00`);
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export default function FocusPage() {
  const { data, today, commit } = useAppData();

  const durations = useMemo(() => readDurations(data.settings), [data.settings]);
  const [mode, setMode] = useState<Mode>('focus');
  const [remaining, setRemaining] = useState(() => readDurations(data.settings).focus * 60);
  const [running, setRunning] = useState(false);
  /** 本轮结束的时间戳；用截止时间算剩余，切后台回来也不会走慢 */
  const [endsAt, setEndsAt] = useState<number | null>(null);
  /** 本轮已完成的番茄数，满 4 个进长休息 */
  const [cycle, setCycle] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const settledRef = useRef(false);
  /** 每完成一个番茄 +1；0 表示不在庆祝，5 秒后自动归零 */
  const [celebrateKey, setCelebrateKey] = useState(0);
  const celebrateTimer = useRef<number | null>(null);

  const [draftFocus, setDraftFocus] = useState(String(durations.focus));
  const [draftShort, setDraftShort] = useState(String(durations.short));
  const [draftLong, setDraftLong] = useState(String(durations.long));

  const [title, setTitle] = useState('');
  const [estimate, setEstimate] = useState('3');

  const total = durations[mode] * 60;
  const activeTask = data.focusTasks.find((task) => task.id === activeId) ?? null;

  const todayRecords = data.pomodoroRecords.filter((r) => r.completedAt.slice(0, 10) === today);
  const todayMinutes = todayRecords.reduce((acc, r) => acc + r.minutes, 0);

  const stats = useMemo(() => {
    const records = data.pomodoroRecords;
    const days = new Set(records.map((r) => r.completedAt.slice(0, 10)));
    const monthPrefix = today.slice(0, 7);
    return {
      totalCount: records.length,
      totalMinutes: records.reduce((acc, r) => acc + r.minutes, 0),
      streak: countStreak(days, today),
      monthDays: [...days].filter((d) => d.startsWith(monthPrefix)).length,
      doneDates: [...days].map((d) => new Date(`${d}T00:00:00`)).filter((d) => !Number.isNaN(d.getTime())),
    };
  }, [data.pomodoroRecords, today]);

  /** 小新的状态：庆祝优先，其次看计时器在哪个阶段 */
  const shinchanState: ShinchanState =
    celebrateKey > 0
      ? 'celebrate'
      : mode !== 'focus'
        ? 'breaking'
        : running
          ? 'focusing'
          : remaining < total
            ? 'paused'
            : 'idle';

  // 庆祝 5 秒后收掉，回到休息态
  useEffect(() => {
    return () => {
      if (celebrateTimer.current !== null) window.clearTimeout(celebrateTimer.current);
    };
  }, []);

  const countForTask = (taskId: string) =>
    data.pomodoroRecords.filter((r) => r.taskId === taskId).length;

  /* ---------- 计时 ---------- */

  /** 一次计时走完：专注则记账，休息则回到专注 */
  const settle = useCallback(() => {
    if (settledRef.current) return;
    settledRef.current = true;
    setRunning(false);
    setEndsAt(null);

    if (mode === 'focus') {
      // 完整走完才记一条；中途结束不会走到这里
      commit((d) =>
        addPomodoroRecord(d, {
          taskId: activeTask?.id ?? null,
          taskTitle: activeTask?.title ?? '自由专注',
          minutes: durations.focus,
        }),
      );
      const done = cycle + 1;
      setCycle(done);
      // 小新弹跳庆祝 5 秒
      setCelebrateKey((n) => n + 1);
      if (celebrateTimer.current !== null) window.clearTimeout(celebrateTimer.current);
      celebrateTimer.current = window.setTimeout(() => setCelebrateKey(0), 5200);
      const nextMode: Mode = done % 4 === 0 ? 'long' : 'short';
      setMode(nextMode);
      setRemaining(durations[nextMode] * 60);
      toast.success(
        nextMode === 'long'
          ? `第 ${done} 个番茄完成，去长休息 ${durations.long} 分钟`
          : `番茄完成，休息 ${durations.short} 分钟`,
      );
      return;
    }

    setMode('focus');
    setRemaining(durations.focus * 60);
    toast.success('休息结束，回来继续');
  }, [mode, cycle, durations, activeTask, commit]);

  useEffect(() => {
    if (!running || endsAt === null) return;
    const timer = window.setInterval(() => {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      if (left > 0) {
        setRemaining(left);
        return;
      }
      setRemaining(0);
      settle();
    }, 250);
    return () => window.clearInterval(timer);
  }, [running, endsAt, settle]);

  const beginSession = (seconds: number) => {
    settledRef.current = false;
    setRemaining(seconds);
    setEndsAt(Date.now() + seconds * 1000);
    setRunning(true);
  };

  const startOrResume = () => {
    beginSession(remaining > 0 ? remaining : total);
  };

  const pause = () => {
    if (endsAt !== null) {
      setRemaining(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    }
    setRunning(false);
    setEndsAt(null);
  };

  const endEarly = () => {
    settledRef.current = true;
    setRunning(false);
    setEndsAt(null);
    setRemaining(total);
    toast.info(mode === 'focus' ? '这次不算番茄，重新开始吧' : '休息提前结束了');
  };

  const switchMode = (next: Mode) => {
    if (running) return;
    settledRef.current = false;
    setMode(next);
    setRemaining(durations[next] * 60);
    setEndsAt(null);
  };

  const applyDurations = () => {
    const next: PomodoroDurations = {
      focus: clampMinutes(Number(draftFocus), durations.focus),
      short: clampMinutes(Number(draftShort), durations.short),
      long: clampMinutes(Number(draftLong), durations.long),
    };
    commit((d) => ({ ...d, settings: { ...d.settings, focus: next } }));
    setDraftFocus(String(next.focus));
    setDraftShort(String(next.short));
    setDraftLong(String(next.long));
    if (!running) {
      settledRef.current = false;
      setRemaining(next[mode] * 60);
      setEndsAt(null);
    }
    toast.success('时长已保存');
  };

  /* ---------- 任务 ---------- */

  const submitTask = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    commit((d) => addFocusTask(d, { title: trimmed, estimate: Number(estimate) || 1 }));
    setTitle('');
    setEstimate('3');
  };

  const listHeader = (
    <div className="flex items-baseline justify-between px-0.5">
      <span className="text-[12px] font-semibold text-[var(--notes-text)]">学习任务</span>
      <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">
        未完成 {data.focusTasks.filter((t) => !t.done).length} / 共 {data.focusTasks.length}
      </span>
    </div>
  );

  return (
    <ThreePane
      listHeader={listHeader}
      list={
        <div className="notes-enter">
          {data.focusTasks.length === 0 ? (
            <EmptyState
              title="还没有学习任务"
              description="右边加一个要啃的任务，点它的标题就能设为当前专注目标。"
            />
          ) : (
            data.focusTasks.map((task) => (
              <FocusTaskRow
                key={task.id}
                task={task}
                donePomodoros={countForTask(task.id)}
                selected={activeId === task.id}
                onSelect={() => setActiveId((prev) => (prev === task.id ? null : task.id))}
                onToggle={() => commit((d) => toggleFocusTask(d, task.id))}
                onDelete={() => {
                  if (activeId === task.id) setActiveId(null);
                  commit((d) => removeFocusTask(d, task.id));
                }}
              />
            ))
          )}
        </div>
      }
    >
      <PageHeader
        title="陪伴学习"
        description={`${durations.focus} 分钟专注 + ${durations.short} 分钟短休息，满 4 个番茄长休息 ${durations.long} 分钟`}
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <div className="min-w-0 space-y-4">
          <SectionCard bodyClassName="px-5 py-6">
            <div className="flex flex-col items-center">
              <div className="mb-4 flex gap-1 rounded-[8px] bg-[var(--notes-field)] p-0.5">
                {MODE_ORDER.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => switchMode(item)}
                    aria-label={`切换到${MODE_LABEL[item]}`}
                    aria-pressed={mode === item}
                    disabled={running}
                    className={cn(
                      'rounded-[6px] px-3 py-1 text-[12px] transition-colors disabled:opacity-50',
                      mode === item
                        ? 'bg-[var(--card)] font-medium text-[var(--notes-text)] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                        : 'text-[var(--notes-text-2)] hover:text-[var(--notes-text)]',
                    )}
                  >
                    {MODE_LABEL[item]} {durations[item]} 分
                  </button>
                ))}
              </div>

              <TimerRing
                progress={(total - remaining) / total}
                timeText={fmtClock(remaining)}
                modeLabel={MODE_LABEL[mode]}
                subLabel={
                  mode === 'focus'
                    ? activeTask
                      ? activeTask.title
                      : '还没选任务，也可以直接专注'
                    : '站起来动动，别刷手机太久'
                }
              />

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                {!running ? (
                  <Button type="button" className="h-9 gap-1.5" onClick={startOrResume}>
                    <Play className="h-3.5 w-3.5" strokeWidth={1.8} />
                    {remaining === total ? '开始' : '继续'}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 gap-1.5"
                    onClick={pause}
                  >
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.8} />
                    暂停
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  className="h-9 gap-1.5"
                  onClick={endEarly}
                  disabled={!running && remaining === total}
                >
                  <Square className="h-3.5 w-3.5" strokeWidth={1.8} />
                  提前结束
                </Button>
              </div>

              <p className="mt-3 text-[11px] text-[var(--notes-text-2)]">
                距离长休息还差 {4 - (cycle % 4)} 个番茄（本轮已完成 {cycle % 4} 个）
              </p>

              <div className="mt-5 w-full max-w-[420px] border-t border-[var(--notes-sep)] pt-4">
                <ShinchanCompanion
                  state={shinchanState}
                  celebrateKey={celebrateKey}
                  taskTitle={activeTask?.title ?? null}
                />
              </div>
            </div>
          </SectionCard>

          <SectionCard title="新任务" hint="估计要吃几个番茄">
            <form
              aria-label="新建学习任务"
              className="flex flex-wrap items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submitTask();
              }}
              noValidate
            >
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="要啃的东西，比如 概率论第三章习题"
                aria-label="任务名称"
                className="h-9 min-w-[200px] flex-1 text-sm"
              />
              <Input
                value={estimate}
                onChange={(e) => setEstimate(e.target.value.replace(/[^\d]/g, ''))}
                inputMode="numeric"
                aria-label="预计番茄数"
                className="h-9 w-16 text-sm tabular-nums"
              />
              <Button type="submit" size="sm" className="h-9 gap-1" disabled={!title.trim()}>
                <Plus className="h-4 w-4" strokeWidth={1.8} />
                添加
              </Button>
            </form>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard title="计时设置" hint="自动记住">
            <div className="space-y-2">
              {(
                [
                  ['专注', draftFocus, setDraftFocus, '专注分钟'],
                  ['短休息', draftShort, setDraftShort, '短休息分钟'],
                  ['长休息', draftLong, setDraftLong, '长休息分钟'],
                ] as Array<[string, string, (v: string) => void, string]>
              ).map(([label, value, onChange, aria]) => (
                <div key={label} className="flex items-center justify-between gap-3">
                  <span className="text-[12px] text-[var(--notes-text)]">{label}</span>
                  <div className="flex items-center gap-1.5">
                    <Input
                      value={value}
                      onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ''))}
                      inputMode="numeric"
                      aria-label={aria}
                      disabled={running}
                      className="h-8 w-16 text-center text-[13px] tabular-nums"
                    />
                    <span className="text-[11px] text-[var(--notes-text-2)]">分钟</span>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-1 h-8 w-full gap-1.5"
                onClick={applyDurations}
                disabled={running}
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.8} />
                应用时长
              </Button>
            </div>
          </SectionCard>

          <SectionCard title="今天完成的" hint="只有完整番茄才计入">
            {todayRecords.length === 0 ? (
              <p className="text-[11px] leading-relaxed text-[var(--notes-text-2)]">
                还一个都没完成，开始第一个吧。
              </p>
            ) : (
              <ul className="space-y-1.5">
                {todayRecords.slice(0, 5).map((record) => (
                  <li
                    key={record.id}
                    className="flex items-baseline justify-between gap-2 text-[11px]"
                  >
                    <span className="min-w-0 truncate text-[var(--notes-text)]">
                      {record.taskTitle}
                    </span>
                    <span className="shrink-0 tabular-nums text-[var(--notes-text-2)]">
                      {fmtTime(record.completedAt)} · {record.minutes} 分
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>

      <SectionCard title="专注统计" hint="只有完整番茄才计入" className="mt-4">
        <div className="grid grid-cols-2 gap-2">
          <StatCard label="今日番茄" value={`${todayRecords.length} 个`} hint="完整走完才算" />
          <StatCard label="今日专注" value={fmtMinutes(todayMinutes)} hint="今天累计的专注时长" />
          <StatCard
            label="累计专注"
            value={fmtMinutes(stats.totalMinutes)}
            hint={`共 ${stats.totalCount} 个番茄`}
          />
          <StatCard
            label="连续打卡"
            value={`${stats.streak} 天`}
            hint={stats.streak > 0 ? '每天至少一个番茄' : '今天开张就算一天'}
          />
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-[var(--notes-sep)] pt-4 sm:flex-row sm:items-start">
          <Calendar
            className="shin-cal"
            showOutsideDays={false}
            modifiers={{ done: stats.doneDates }}
            modifiersClassNames={{ done: 'shin-done' }}
            defaultMonth={new Date(`${today}T00:00:00`)}
            formatters={{
              formatCaption: (date) => `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`,
              formatWeekdayName: (date) => '日一二三四五六'[date.getDay()],
            }}
          />
          <div className="min-w-0 space-y-2">
            <p className="text-[11px] font-semibold text-[var(--notes-text)]">打卡日历</p>
            <p className="flex items-center gap-1.5 text-[11px] text-[var(--notes-text-2)]">
              <span className="inline-block h-4 w-4 rounded-[5px] border border-[var(--accent-border)] bg-[var(--notes-blue-bg)]" />
              蓝底 ＝ 那天至少完成 1 个番茄
            </p>
            <p className="text-[11px] leading-relaxed text-[var(--notes-text-2)]">
              {`本月打卡 ${stats.monthDays} 天，累计 ${stats.totalCount} 个番茄、${fmtMinutes(
                stats.totalMinutes,
              )}的专注。`}
            </p>
            <p className="text-[11px] leading-relaxed text-[var(--notes-text-2)]">
              连续天数从今天往回数，今天还没开张就从昨天算。
            </p>
          </div>
        </div>
      </SectionCard>
    </ThreePane>
  );
}
