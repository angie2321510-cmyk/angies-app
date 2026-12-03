import { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import EmptyState from '@/components/common/EmptyState';
import type { IStudyPlan } from '@/lib/types';
import { cn } from '@/lib/utils';
import { fmtMinutes } from '@/lib/format';

interface PlanListProps {
  date: string;
  plans: IStudyPlan[];
  onAdd: (content: string, minutes: number | null) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function PlanList({ date, plans, onAdd, onToggle, onDelete }: PlanListProps) {
  const [content, setContent] = useState('');
  const [minutes, setMinutes] = useState('');

  const submit = () => {
    const text = content.trim();
    if (!text) return;
    const parsed = minutes.trim() === '' ? null : Math.max(0, Number(minutes));
    onAdd(text, parsed !== null && Number.isFinite(parsed) ? parsed : null);
    setContent('');
    setMinutes('');
  };

  return (
    <div>
      <p className="mb-2 text-[12px] text-muted-foreground">
        {date} 的安排 · 共 {plans.length} 项
      </p>

      <form
        aria-label="添加学习计划"
        className="mb-2 flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        <Input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="今天要学什么"
          aria-label="学习计划内容"
          className="h-8 min-w-[140px] flex-1 border-border bg-background text-sm"
        />
        <Input
          value={minutes}
          onChange={(e) => setMinutes(e.target.value.replace(/[^\d]/g, ''))}
          placeholder="分钟"
          aria-label="预计时长"
          inputMode="numeric"
          className="h-8 w-20 border-border bg-background text-sm"
        />
        <Button type="submit" size="sm" className="h-8 gap-1" disabled={!content.trim()}>
          <Plus className="h-3.5 w-3.5" />
          添加
        </Button>
      </form>

      {plans.length === 0 ? (
        <EmptyState title="这天还没有安排" description="加一条今天要完成的学习内容。" />
      ) : (
        <ul className="divide-y divide-border/70">
          {plans.map((plan) => (
            <li key={plan.id} className="group flex items-center gap-2.5 py-2">
              <button
                type="button"
                onClick={() => onToggle(plan.id)}
                aria-label={plan.done ? `取消完成 ${plan.content}` : `完成 ${plan.content}`}
                aria-pressed={plan.done}
                className={cn(
                  'grid h-4 w-4 shrink-0 place-items-center rounded-full border',
                  plan.done
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted-foreground/60',
                )}
              >
                {plan.done ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    'truncate text-sm',
                    plan.done ? 'text-muted-foreground line-through' : 'text-foreground',
                  )}
                >
                  {plan.content}
                </p>
                {plan.minutes ? (
                  <p className="text-[11px] text-muted-foreground">{fmtMinutes(plan.minutes)}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onDelete(plan.id)}
                aria-label={`删除计划 ${plan.content}`}
                className="rounded p-1.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
