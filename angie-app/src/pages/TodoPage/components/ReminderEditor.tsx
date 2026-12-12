import { useState } from 'react';
import { toast } from 'sonner';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { askNotifyPermission } from '@/lib/notify';
import { OFFSET_OPTIONS, WEEKDAY_LABELS, fromLocalInputValue, repeatLabel, toLocalInputValue } from '@/lib/reminders';
import type { IReminder, ReminderInput, RepeatRule } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * EXPORTS: ReminderEditor
 *
 * 提醒编辑面板：新建待办和修改已有待办共用同一块。
 * 点「保存」时才申请通知权限——浏览器要求必须在用户手势里申请。
 */

type RepeatType = RepeatRule['type'];

const REPEAT_OPTIONS: Array<{ value: RepeatType; label: string }> = [
  { value: 'none', label: '不重复' },
  { value: 'daily', label: '每天' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
  { value: 'yearly', label: '每年' },
];

function nextRoundTime(): number {
  const now = new Date();
  now.setSeconds(0, 0);
  now.setMinutes(now.getMinutes() + 10);
  return now.getTime();
}

function quickToday(hour: number): number {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, 0, 0, 0);
  if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
  return target.getTime();
}

function quickTomorrow(hour: number): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, hour, 0, 0, 0).getTime();
}

function weekdayOf(ms: number): number {
  const w = new Date(ms).getDay();
  return w === 0 ? 7 : w;
}

interface ReminderEditorProps {
  /** 编辑已有提醒时传进来；新建时为空 */
  initial?: IReminder | null;
  onSave: (input: ReminderInput) => void;
  onRemove?: () => void;
  onCancel: () => void;
}

export default function ReminderEditor({
  initial,
  onSave,
  onRemove,
  onCancel,
}: ReminderEditorProps) {
  const initialBase = initial
    ? initial.triggerAt + initial.offsetMinutes * 60_000
    : nextRoundTime();

  const [baseValue, setBaseValue] = useState(toLocalInputValue(initialBase));
  const [offset, setOffset] = useState(initial?.offsetMinutes ?? 0);
  const [repeatType, setRepeatType] = useState<RepeatType>(initial?.repeat.type ?? 'none');
  const [weekdays, setWeekdays] = useState<number[]>(
    initial?.repeat.type === 'weekly' ? initial.repeat.weekdays : [weekdayOf(initialBase)],
  );
  const [monthDay, setMonthDay] = useState(
    initial?.repeat.type === 'monthly' ? initial.repeat.day : new Date(initialBase).getDate(),
  );
  const [yearMonth, setYearMonth] = useState(
    initial?.repeat.type === 'yearly' ? initial.repeat.month : new Date(initialBase).getMonth() + 1,
  );
  const [yearDay, setYearDay] = useState(
    initial?.repeat.type === 'yearly' ? initial.repeat.day : new Date(initialBase).getDate(),
  );

  const baseAt = fromLocalInputValue(baseValue);
  const invalid = baseAt === null;

  const buildRepeat = (): RepeatRule => {
    if (repeatType === 'daily') return { type: 'daily' };
    if (repeatType === 'weekly') {
      return { type: 'weekly', weekdays: weekdays.length > 0 ? [...weekdays].sort() : [weekdayOf(initialBase)] };
    }
    if (repeatType === 'monthly') return { type: 'monthly', day: monthDay };
    if (repeatType === 'yearly') return { type: 'yearly', month: yearMonth, day: yearDay };
    return { type: 'none' };
  };

  const preview = !invalid ? baseAt - offset * 60_000 : null;

  const submit = () => {
    if (baseAt === null) {
      toast.error('先选一个有效的提醒时间');
      return;
    }
    onSave({ baseAt, repeat: buildRepeat(), offsetMinutes: offset, channel: 'local' });
    // 申请授权放在这里：保存提醒是明确的用户动作
    void askNotifyPermission().then((state) => {
      if (state === 'denied') {
        toast.error('提醒已保存，但浏览器拒绝了通知权限，到点只会在页面里提示。');
      } else if (state === 'unsupported') {
        toast.message('这个浏览器不支持系统通知，提醒只会在页面打开时生效。');
      }
    });
  };

  const chip = (active: boolean) =>
    cn(
      'rounded-full px-2.5 py-[3px] text-[11px] transition-colors',
      active
        ? 'bg-[var(--notes-blue-bg)] font-medium text-[var(--notes-blue)]'
        : 'text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)]',
    );

  return (
    <div className="rounded-lg border border-[var(--notes-sep)] bg-[var(--notes-sidebar)] p-3">
      <div className="flex items-center gap-1.5 text-[11px] text-[var(--notes-text-2)]">
        <Bell className="h-3.5 w-3.5" strokeWidth={1.6} />
        到点提醒
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button type="button" className={chip(false)} onClick={() => setBaseValue(toLocalInputValue(quickToday(20)))}>
          今天 20:00
        </button>
        <button type="button" className={chip(false)} onClick={() => setBaseValue(toLocalInputValue(quickTomorrow(9)))}>
          明天 09:00
        </button>
        <button
          type="button"
          className={chip(false)}
          onClick={() => setBaseValue(toLocalInputValue(Date.now() + 60 * 60_000))}
        >
          1 小时后
        </button>
        <input
          type="datetime-local"
          aria-label="提醒时间"
          value={baseValue}
          onChange={(e) => setBaseValue(e.target.value)}
          className="h-8 rounded-md border border-border bg-background px-2 text-[12px] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] text-[var(--notes-text-2)]">提前</span>
        <select
          aria-label="提前量"
          value={offset}
          onChange={(e) => setOffset(Number(e.target.value))}
          className="h-8 rounded-md border border-border bg-background px-2 text-[12px]"
        >
          {OFFSET_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <span className="ml-1 text-[11px] text-[var(--notes-text-2)]">重复</span>
        <select
          aria-label="重复"
          value={repeatType}
          onChange={(e) => setRepeatType(e.target.value as RepeatType)}
          className="h-8 rounded-md border border-border bg-background px-2 text-[12px]"
        >
          {REPEAT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {repeatType === 'weekly' ? (
        <div className="mt-2 flex flex-wrap items-center gap-1" role="group" aria-label="选择星期">
          {WEEKDAY_LABELS.map((label, index) => {
            const day = index + 1;
            const active = weekdays.includes(day);
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setWeekdays((prev) =>
                    prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
                  )
                }
                className={cn(
                  'grid h-7 w-7 place-items-center rounded-full text-[11px] transition-colors',
                  active
                    ? 'bg-[var(--notes-blue)] text-white'
                    : 'text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)]',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      ) : null}

      {repeatType === 'monthly' ? (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--notes-text-2)]">
          每月
          <input
            type="number"
            min={1}
            max={31}
            value={monthDay}
            aria-label="每月几号"
            onChange={(e) => setMonthDay(Math.min(31, Math.max(1, Number(e.target.value) || 1)))}
            className="h-7 w-14 rounded-md border border-border bg-background px-1.5 text-center text-[12px] text-foreground"
          />
          日（小月自动落到月末）
        </div>
      ) : null}

      {repeatType === 'yearly' ? (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--notes-text-2)]">
          每年
          <input
            type="number"
            min={1}
            max={12}
            value={yearMonth}
            aria-label="每年几月"
            onChange={(e) => setYearMonth(Math.min(12, Math.max(1, Number(e.target.value) || 1)))}
            className="h-7 w-12 rounded-md border border-border bg-background px-1.5 text-center text-[12px] text-foreground"
          />
          月
          <input
            type="number"
            min={1}
            max={31}
            value={yearDay}
            aria-label="每年几号"
            onChange={(e) => setYearDay(Math.min(31, Math.max(1, Number(e.target.value) || 1)))}
            className="h-7 w-12 rounded-md border border-border bg-background px-1.5 text-center text-[12px] text-foreground"
          />
          日
        </div>
      ) : null}

      <p className="mt-2 text-[11px] leading-relaxed text-[var(--notes-text-2)]">
        {preview === null
          ? '时间还没填好'
          : `会在 ${toLocalInputValue(preview).replace('T', ' ')} 提醒${
              offset > 0 ? `（提前 ${offset >= 1440 ? '1 天' : `${offset} 分钟`}）` : ''
            }${repeatType === 'none' ? '' : ` · ${repeatLabel(buildRepeat())}`}`}
      </p>

      <div className="mt-2.5 flex items-center gap-2">
        <Button type="button" size="sm" className="h-8" onClick={submit} disabled={invalid}>
          保存提醒
        </Button>
        <Button type="button" size="sm" variant="ghost" className="h-8" onClick={onCancel}>
          取消
        </Button>
        {initial && onRemove ? (
          <button
            type="button"
            onClick={onRemove}
            className="ml-auto text-[11px] text-[var(--notes-text-2)] hover:text-[var(--destructive)]"
          >
            删除这条提醒
          </button>
        ) : null}
      </div>
    </div>
  );
}
