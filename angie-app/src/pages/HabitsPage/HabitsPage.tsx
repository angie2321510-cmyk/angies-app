import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { addHabit, removeHabit, toggleHabitCheckin } from '@/store/mutations';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import HabitCard from '@/pages/HabitsPage/components/HabitCard';
import type { IHabit } from '@/lib/types';

export default function HabitsPage() {
  const { data, today, commit } = useAppData();
  const [name, setName] = useState('');
  const [pendingDelete, setPendingDelete] = useState<IHabit | null>(null);

  const checkedCount = data.habits.filter((h) => h.checkins.includes(today)).length;
  const total = data.habits.length;

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    commit((d) => addHabit(d, trimmed));
    toast.success(`已添加习惯「${trimmed}」`);
    setName('');
  };

  return (
    <>
      <PageHeader
        title="习惯"
        description={total > 0 ? `今天已打卡 ${checkedCount} / ${total}` : '设几个每天要做的动作'}
      />

      <form
        aria-label="新建习惯"
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        noValidate
      >
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="要养成的习惯，比如 运动 / 早睡 / 喝水"
          aria-label="习惯名称"
          className="h-9 min-w-[220px] flex-1 border-border bg-background text-sm"
        />
        <Button type="submit" size="sm" className="h-9 gap-1" disabled={!name.trim()}>
          <Plus className="h-4 w-4" />
          添加
        </Button>
      </form>

      <div className="mt-4">
        {total === 0 ? (
          <EmptyState
            title="还没有设置习惯"
            description="先加一个想每天坚持的动作，打卡会记录连续天数。"
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.habits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                today={today}
                onToggle={() => commit((d) => toggleHabitCheckin(d, habit.id, today))}
                onDelete={() => setPendingDelete(habit)}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除这个习惯？"
        description={
          pendingDelete
            ? `「${pendingDelete.name}」的打卡记录会一起删除（共 ${pendingDelete.checkins.length} 次）。`
            : undefined
        }
        confirmLabel="删除"
        onConfirm={() => {
          if (pendingDelete) commit((d) => removeHabit(d, pendingDelete.id));
        }}
        onClose={() => setPendingDelete(null)}
      />
    </>
  );
}
