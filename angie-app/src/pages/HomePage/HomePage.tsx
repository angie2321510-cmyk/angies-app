import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, CheckCircle2, Circle } from 'lucide-react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { addNote } from '@/store/mutations';
import {
  bodyStats,
  buildTodayTimeline,
  categoryBreakdown,
  countTodayTodo,
  ledgerSummary,
  readKcalTarget,
  readTargetWeight,
  sumMeals,
  weeklyLedger,
  weightSeries,
} from '@/store/selectors';
import { weekdayMon } from '@/lib/date';
import { fmtMoney, fmtKcal } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import StatCard from '@/components/common/StatCard';
import EmptyState from '@/components/common/EmptyState';
import WeightChart from '@/components/charts/WeightChart';
import CategoryBars from '@/pages/LedgerPage/components/CategoryBars';

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

export default function HomePage() {
  const { data, today, commit } = useAppData();
  const navigate = useNavigate();
  const [memo, setMemo] = useState('');

  const [, month, day] = today.split('-');
  const dateLabel = `${Number(month)}月${Number(day)}日 星期${WEEKDAYS[weekdayMon(today) - 1]}`;

  const todoCount = countTodayTodo(data.todos, today);
  const intake = sumMeals(data.meals, today);
  const checkedHabits = data.habits.filter((h) => h.checkins.includes(today)).length;
  const monthLedger = ledgerSummary(data.ledger, 'thisMonth', today);
  const week = weeklyLedger(data.ledger, today);
  const categories = categoryBreakdown(data.ledger, 'thisMonth', today);
  const timeline = buildTodayTimeline(data, today);
  const target = readTargetWeight(data.settings);
  const kcal = readKcalTarget(data.settings);
  const stats = bodyStats(data.bodyRecords, today, target);
  const series = weightSeries(data.bodyRecords, today, 30).slice(-14);
  const recentNotes = data.notes
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  const submitMemo = () => {
    const text = memo.trim();
    if (!text) return;
    commit((d) => addNote(d, text, '未分类'));
    setMemo('');
    toast.success('已存入灵感记');
  };

  return (
    <>
      <PageHeader
        title={dateLabel}
        description={
          timeline.length > 0
            ? `今天有 ${timeline.length} 件事排在时间线上`
            : '今天没有排定的事，可以先写一条备忘'
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="今日待办"
          value={`${todoCount.done} / ${todoCount.total}`}
          hint="到期在今天的事"
          onClick={() => navigate('/todo')}
        />
        <StatCard
          label="今日热量"
          value={`${fmtKcal(intake)} / ${kcal.max}`}
          hint={intake > kcal.max ? '已超出上限' : '千卡'}
          tone={intake > kcal.max ? 'warning' : 'default'}
          onClick={() => navigate('/diet')}
        />
        <StatCard
          label="今日打卡"
          value={`${checkedHabits} / ${data.habits.length}`}
          hint="习惯完成情况"
          onClick={() => navigate('/habits')}
        />
        <StatCard
          label="本月结余"
          value={`¥${fmtMoney(monthLedger.balance)}`}
          hint={`收 ${fmtMoney(monthLedger.income)} · 支 ${fmtMoney(monthLedger.expense)}`}
          tone={monthLedger.balance < 0 ? 'warning' : 'default'}
          onClick={() => navigate('/ledger')}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          <SectionCard
            title="今日计划"
            hint={`${timeline.length} 项`}
            actions={
              <Link
                to="/schedule"
                className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-primary"
              >
                课程与计划
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          >
            {timeline.length === 0 ? (
              <EmptyState
                title="今天没有安排"
                description="课表、学习计划和到期的待办会自动汇总到这里。"
              />
            ) : (
              <ol className="space-y-1.5">
                {timeline.map((item) => (
                  <li
                    key={item.key}
                    className={cn(
                      'flex items-start gap-2.5 rounded-md px-2 py-1.5',
                      item.overdueDays ? 'bg-warning/10' : 'hover:bg-secondary/50',
                    )}
                  >
                    <span className="mt-0.5 shrink-0">
                      {item.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                      ) : (
                        <Circle
                          className={cn(
                            'h-3.5 w-3.5',
                            item.overdueDays ? 'text-warning' : 'text-muted-foreground/50',
                          )}
                        />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          'truncate text-[13px] leading-5 text-foreground',
                          item.done && 'text-muted-foreground line-through',
                        )}
                      >
                        {item.title}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.overdueDays ? `逾期 ${item.overdueDays} 天 · ` : ''}
                        {item.meta}
                      </p>
                    </div>
                    <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                      {item.kind === 'course' ? '课程' : item.kind === 'plan' ? '计划' : '待办'}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>

          <SectionCard title="快速备忘" hint="回车即存进灵感记">
            <form
              aria-label="快速备忘"
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submitMemo();
              }}
              noValidate
            >
              <Input
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="突然想到的事，先丢进来"
                aria-label="备忘内容"
                className="h-9 flex-1 border-border bg-background text-sm"
              />
              <Button type="submit" size="sm" className="h-9" disabled={!memo.trim()}>
                存下
              </Button>
            </form>

            <div className="mt-3">
              {recentNotes.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">还没有备忘，上面写一条试试。</p>
              ) : (
                <ul className="space-y-1.5">
                  {recentNotes.map((note) => (
                    <li key={note.id} className="flex items-baseline gap-2 text-[12px]">
                      <span className="text-muted-foreground">·</span>
                      <span className="flex-1 truncate text-foreground">{note.content}</span>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {note.category}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                to="/notes"
                className="mt-2 inline-flex items-center gap-0.5 text-[11px] text-muted-foreground hover:text-primary"
              >
                查看全部灵感
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard
            title="体重"
            hint={`目标 ${target} 斤`}
            actions={
              <Link to="/body" className="text-[11px] text-muted-foreground hover:text-primary">
                记录
              </Link>
            }
          >
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] font-semibold leading-none tabular-nums text-foreground">
                {stats.current === null ? '—' : `${stats.current} 斤`}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {stats.gapToTarget === null
                  ? '还没有记录'
                  : stats.gapToTarget > 0
                    ? `还差 ${stats.gapToTarget} 斤`
                    : '已到目标'}
              </span>
            </div>
            <div className="mt-2">
              <WeightChart records={series} compact target={target} />
            </div>
          </SectionCard>

          <SectionCard
            title="本周收支"
            actions={
              <Link to="/ledger" className="text-[11px] text-muted-foreground hover:text-primary">
                记账
              </Link>
            }
          >
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                ['收入', week.income],
                ['支出', week.expense],
                ['结余', week.balance],
              ].map(([label, value]) => (
                <div key={label as string} className="rounded-md bg-secondary/60 py-2">
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p
                    className={cn(
                      'mt-0.5 text-[13px] font-medium tabular-nums',
                      label === '结余' && (value as number) < 0
                        ? 'text-warning'
                        : 'text-foreground',
                    )}
                  >
                    {fmtMoney(value as number)}
                  </p>
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            title="本月支出构成"
            actions={
              <Link to="/ledger" className="text-[11px] text-muted-foreground hover:text-primary">
                明细
              </Link>
            }
          >
            <CategoryBars slices={categories} />
          </SectionCard>

          <SectionCard title="今日课程">
            {(() => {
              const courses = timeline.filter((i) => i.kind === 'course');
              if (courses.length === 0) {
                return (
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <CalendarDays className="h-3 w-3" />
                    今天没课
                  </p>
                );
              }
              return (
                <ul className="space-y-1 text-[12px]">
                  {courses.map((c) => (
                    <li key={c.key} className="flex justify-between gap-2">
                      <span className="truncate text-foreground">{c.title}</span>
                      <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground">
                        {c.meta.split(' · ')[1]}
                      </span>
                    </li>
                  ))}
                </ul>
              );
            })()}
          </SectionCard>
        </div>
      </div>
    </>
  );
}
