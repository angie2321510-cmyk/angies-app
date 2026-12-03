import { useState } from 'react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import {
  addStudyPlan,
  removeCourse,
  removeStudyPlan,
  toggleStudyPlan,
  upsertCourse,
} from '@/store/mutations';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import WeekGrid from '@/pages/SchedulePage/components/WeekGrid';
import CourseDialog from '@/pages/SchedulePage/components/CourseDialog';
import PlanCalendar from '@/pages/SchedulePage/components/PlanCalendar';
import PlanList from '@/pages/SchedulePage/components/PlanList';
import type { ICourse } from '@/lib/types';
import { cn } from '@/lib/utils';

type TabKey = 'week' | 'plan';

interface DialogState {
  weekday: ICourse['weekday'];
  period: ICourse['period'];
  course?: ICourse;
}

export default function SchedulePage() {
  const { data, today, commit } = useAppData();
  const [tab, setTab] = useState<TabKey>('week');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const [cursor, setCursor] = useState(() => {
    const [y, m] = today.split('-').map(Number);
    return { year: y, month: m };
  });

  const planDates = new Set(data.studyPlans.map((p) => p.date));
  const dayPlans = data.studyPlans
    .filter((p) => p.date === selectedDate)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <>
      <PageHeader title="课程与计划" description="周课表设一次每周循环，学习计划按具体某天安排" />

      <div className="mb-4 flex gap-1 rounded-md border border-border bg-card p-0.5 w-fit">
        {(
          [
            ['week', '周课表'],
            ['plan', '学习计划'],
          ] as Array<[TabKey, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              'rounded px-3.5 py-1.5 text-xs transition-colors',
              tab === key
                ? 'bg-accent font-medium text-accent-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'week' ? (
        <SectionCard
          title="周课表"
          hint="点空白格添加，点已有课程修改"
          bodyClassName="p-3"
        >
          <WeekGrid data={data} onPick={(weekday, period, course) => setDialog({ weekday, period, course })} />
          <p className="mt-2 px-1 text-[11px] text-muted-foreground">
            固定第 1–8 节，每节 45 分钟、课间 10 分钟；设一次，每周自动重复。
          </p>
        </SectionCard>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <SectionCard title="选日期">
            <PlanCalendar
              year={cursor.year}
              month={cursor.month}
              today={today}
              selected={selectedDate}
              hasPlan={(date) => planDates.has(date)}
              onSelect={setSelectedDate}
              onChangeMonth={(year, month) => setCursor({ year, month })}
            />
          </SectionCard>
          <SectionCard title="当天计划">
            <PlanList
              date={selectedDate}
              plans={dayPlans}
              onAdd={(content, minutes) => {
                commit((d) => addStudyPlan(d, { date: selectedDate, content, minutes }));
              }}
              onToggle={(id) => commit((d) => toggleStudyPlan(d, id))}
              onDelete={(id) => {
                commit((d) => removeStudyPlan(d, id));
                toast.success('已删除该计划');
              }}
            />
          </SectionCard>
        </div>
      )}

      {dialog ? (
        <CourseDialog
          key={`${dialog.weekday}-${dialog.period}-${dialog.course?.id ?? 'new'}`}
          open
          weekday={dialog.weekday}
          period={dialog.period}
          course={dialog.course}
          onSave={(input) => {
            commit((d) => upsertCourse(d, input));
            toast.success(dialog.course ? '课程已更新' : '课程已添加');
          }}
          onDelete={
            dialog.course
              ? () => {
                  const id = dialog.course?.id;
                  if (id) commit((d) => removeCourse(d, id));
                  setDialog(null);
                  toast.success('课程已删除');
                }
              : undefined
          }
          onClose={() => setDialog(null)}
        />
      ) : null}
    </>
  );
}
