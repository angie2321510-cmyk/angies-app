import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { COURSE_COLORS, COURSE_COLOR_HEX } from '@/lib/types';
import type { CourseColor, CourseInput, ICourse } from '@/lib/types';
import { periodTime } from '@/store/selectors';
import { cn } from '@/lib/utils';

interface CourseDialogProps {
  open: boolean;
  weekday: ICourse['weekday'];
  period: ICourse['period'];
  course?: ICourse;
  onSave: (input: CourseInput) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const DAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export default function CourseDialog({
  open,
  weekday,
  period,
  course,
  onSave,
  onDelete,
  onClose,
}: CourseDialogProps) {
  const [name, setName] = useState(course?.name ?? '');
  const [location, setLocation] = useState(course?.location ?? '');
  const [color, setColor] = useState<CourseColor>(course?.color ?? 'pine');
  const time = periodTime(period);

  const save = () => {
    if (!name.trim()) return;
    onSave({ weekday, period, name: name.trim(), location: location.trim(), color });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>
            {DAY_NAMES[weekday - 1]} 第 {period} 节
          </DialogTitle>
          <DialogDescription>
            {time.start}–{time.end}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <label htmlFor="course-name" className="text-xs text-muted-foreground">
              课程名
            </label>
            <input
              id="course-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：概率论"
              className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>
          <div>
            <label htmlFor="course-location" className="text-xs text-muted-foreground">
              地点（可不填）
            </label>
            <input
              id="course-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="例如：教学楼 A201"
              className="mt-1 h-9 w-full rounded-md border border-border bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">颜色</p>
            <div className="mt-1.5 flex gap-2" role="group" aria-label="课程颜色">
              {COURSE_COLORS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label={`颜色 ${item}`}
                  aria-pressed={color === item}
                  onClick={() => setColor(item)}
                  className={cn(
                    'h-6 w-6 rounded-full border-2 transition-transform',
                    color === item ? 'border-foreground scale-110' : 'border-transparent',
                  )}
                  style={{ backgroundColor: COURSE_COLOR_HEX[item] }}
                />
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          {onDelete ? (
            <Button variant="ghost" className="text-destructive" onClick={onDelete}>
              删除
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              取消
            </Button>
            <Button onClick={save} disabled={!name.trim()} className="gap-1">
              <Plus className="h-4 w-4" />
              保存
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
