import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellOff, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { countMissedSince, runDueReminders, sweepMissed } from '@/lib/reminders';
import { showReminderNotification } from '@/lib/notify';
import { cn } from '@/lib/utils';

/**
 * 提醒调度中心：挂在 Layout 里，全局只渲染一次。
 *
 * 只做三件事：
 * 1) 每 15 秒看一次表，到点的提醒推进一步并弹通知；
 * 2) 启动 / 切回页面 / 察觉系统时间跳变时补一次扫描，把错过的记下来；
 * 3) 有没处理的错过时，右上角给一条汇总，别静默丢掉。
 */

const TICK_MS = 15_000;
/** 两次 tick 间隔超过这个值，就认为页面被休眠或系统时间被改过 */
const CLOCK_JUMP_MS = 2 * 60_000;
const MISS_ACK_KEY = 'reminderMissAckAt';

function missAckAt(settings: Record<string, unknown>): number {
  const raw = settings[MISS_ACK_KEY];
  return typeof raw === 'number' ? raw : 0;
}

export default function ReminderCenter() {
  const { data, commit } = useAppData();
  const navigate = useNavigate();

  const dataRef = useRef(data);
  const commitRef = useRef(commit);
  const sentRef = useRef<Set<string>>(new Set());
  const startedRef = useRef(false);

  // 定时器里要读到最新的数据和 commit，又不想因为它们变化就重建定时器
  useEffect(() => {
    dataRef.current = data;
  }, [data]);
  useEffect(() => {
    commitRef.current = commit;
  }, [commit]);

  const pump = useCallback(
    (now: number, withSweep: boolean) => {
      const current = dataRef.current;
      const base = withSweep ? sweepMissed(current, now).data : current;
      const { data: next, fired } = runDueReminders(base, now);

      // 用函数式提交：这期间用户可能刚好改了别的数据，不能覆盖
      if (next !== current) {
        commitRef.current((prev) => {
          const swept = withSweep ? sweepMissed(prev, now).data : prev;
          return runDueReminders(swept, now).data;
        });
      }

      for (const item of fired) {
        const key = `${item.reminder.id}:${item.reminder.triggerAt}:${item.reminder.snoozeUntil ?? 0}`;
        if (sentRef.current.has(key)) continue;
        sentRef.current.add(key);
        if (sentRef.current.size > 200) sentRef.current.clear();

        const shown = showReminderNotification(
          {
            todoId: item.todoId,
            reminderId: item.reminder.id,
            title: `该去做「${item.todoTitle}」了`,
            body: `${item.todoTitle} · 点一下打开这条待办`,
          },
          () => {
            navigate(`/todo?focus=${encodeURIComponent(item.todoId)}`);
          },
        );
        // 没权限或被拦住时，至少别让它无声无息：页面里给一条
        if (!shown) toast.info(`到点了：${item.todoTitle}`);
      }
    },
    [navigate],
  );

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    let last = Date.now();
    // 启动这一下要带扫描：关机 / 离线期间错过的，先记账
    pump(last, true);

    const timer = window.setInterval(() => {
      const now = Date.now();
      const jumped = Math.abs(now - last) > CLOCK_JUMP_MS + TICK_MS;
      last = now;
      pump(now, jumped);
    }, TICK_MS);

    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      last = now;
      pump(now, false);
    };
    const onFocus = () => {
      const now = Date.now();
      last = now;
      pump(now, false);
    };

    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [pump]);

  const missedCount = countMissedSince(data, missAckAt(data.settings));
  if (missedCount === 0) return null;

  return (
    <div
      role="status"
      className={cn(
        'fixed right-4 top-14 z-40 w-[304px] rounded-lg border border-[var(--notes-sep)]',
        'bg-[var(--card)] p-3 shadow-[0_4px_16px_rgba(0,0,0,0.08)]',
      )}
    >
      <div className="flex items-start gap-2">
        <BellOff
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]"
          strokeWidth={1.6}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-[var(--notes-text)]">
            你有 {missedCount} 条错过的提醒
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--notes-text-2)]">
            到点的时候页面没开着，所以没有响。错过的不补响，攒在这里一次性告诉你。
          </p>
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/todo')}
              className="rounded-md bg-[var(--notes-blue-bg)] px-2 py-1 text-[11px] font-medium text-[var(--notes-blue)]"
            >
              去待办看看
            </button>
            <button
              type="button"
              onClick={() => {
                commit((d) => ({
                  ...d,
                  settings: { ...d.settings, [MISS_ACK_KEY]: Date.now() },
                }));
              }}
              className="rounded-md px-2 py-1 text-[11px] text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)]"
            >
              知道了
            </button>
          </div>
        </div>
        <button
          type="button"
          aria-label="先不管"
          onClick={() => {
            commit((d) => ({
              ...d,
              settings: { ...d.settings, [MISS_ACK_KEY]: Date.now() },
            }));
          }}
          className="rounded p-0.5 text-[var(--notes-text-2)] hover:bg-[var(--notes-hover)]"
        >
          <X className="h-3.5 w-3.5" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}
