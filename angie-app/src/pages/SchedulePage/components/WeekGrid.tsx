import { Plus } from 'lucide-react';
import { COURSE_COLOR_HEX } from '@/lib/types';
import type { IAppData, ICourse } from '@/lib/types';
import { periodTime } from '@/store/selectors';
import { findCourseAt } from '@/store/mutations';
import { cn } from '@/lib/utils';

interface WeekGridProps {
  data: IAppData;
  onPick: (weekday: ICourse['weekday'], period: ICourse['period'], course?: ICourse) => void;
}

const DAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const PERIODS: Array<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8> = [1, 2, 3, 4, 5, 6, 7, 8];

export default function WeekGrid({ data, onPick }: WeekGridProps) {
  return (
    <div className="min-w-0 overflow-x-auto">
      <div
        className="min-w-[680px] grid gap-px overflow-hidden rounded-md border border-border bg-border"
        style={{ gridTemplateColumns: '64px repeat(7, minmax(0, 1fr))' }}
      >
        <div className="bg-secondary/70 px-1 py-2 text-center text-[11px] text-muted-foreground">
          节次
        </div>
        {DAY_LABELS.map((day) => (
          <div
            key={day}
            className="bg-secondary/70 px-1 py-2 text-center text-[11px] font-medium text-foreground"
          >
            {day}
          </div>
        ))}

        {PERIODS.map((period) => {
          const time = periodTime(period);
          return (
            <div key={period} className="contents">
              <div className="flex flex-col items-center justify-center gap-0.5 bg-card px-1 py-1.5">
                <span className="text-[12px] font-medium text-foreground">第 {period} 节</span>
                <span className="text-[10px] tabular-nums text-muted-foreground">{time.start}</span>
              </div>
              {DAY_LABELS.map((day, index) => {
                const weekday = (index + 1) as ICourse['weekday'];
                const course = findCourseAt(data, weekday, period);
                return (
                  <button
                    key={`${weekday}-${period}`}
                    type="button"
                    onClick={() => onPick(weekday, period, course)}
                    aria-label={`${day} 第 ${period} 节${course ? ` ${course.name}` : ' 空白'}`}
                    className={cn(
                      'group relative min-h-[52px] px-1.5 py-1.5 text-left transition-colors',
                      course ? 'bg-card' : 'bg-card/60 hover:bg-secondary/70',
                    )}
                    style={
                      course
                        ? {
                            backgroundColor: `${COURSE_COLOR_HEX[course.color]}14`,
                            boxShadow: `inset 3px 0 0 ${COURSE_COLOR_HEX[course.color]}`,
                          }
                        : undefined
                    }
                  >
                    {course ? (
                      <>
                        <span className="block truncate text-[12px] font-medium leading-4 text-foreground">
                          {course.name}
                        </span>
                        {course.location ? (
                          <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">
                            {course.location}
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <Plus className="h-3.5 w-3.5 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground" />
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
