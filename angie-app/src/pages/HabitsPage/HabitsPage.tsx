import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { addHabit, removeHabit, toggleHabitCheckin } from '@/store/mutations';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ThreePane from '@/components/shell/ThreePane';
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

  const listHeader = (
    <div className="flex items-baseline justify-between px-0.5">
      <span className="text-[12px] font-semibold text-[var(--notes-text)]">我的习惯</span>
      <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">
        {total > 0 ? `今天 ${checkedCount} / ${total}` : '暂无'}
      </span>
    </div>
  );

  return (
    <>
      <ThreePane
        listHeader={listHeader}
        list={
          <div className="notes-enter">
            {total === 0 ? (
              <EmptyState
                title="还没有设置习惯"
                description="右侧加一个想每天坚持的动作，打卡会记录连续天数。"
              />
            ) : (
              data.habits.map((habit) => (
                <HabitCard
                  key={habit.id}
                  habit={habit}
                  today={today}
                  onToggle={() => commit((d) => toggleHabitCheckin(d, habit.id, today))}
                  onDelete={() => setPendingDelete(habit)}
                />
              ))
            )}
          </div>
        }
      >
        <PageHeader
          title="习惯"
          description={total > 0 ? `今天已打卡 ${checkedCount} / ${total}` : '设几个每天要做的动作'}
        />

        <form
          aria-label="新建习惯"
          className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[var(--notes-sep)] bg-[var(--card)] p-3"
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
            className="h-9 min-w-[220px] flex-1 text-sm"
          />
          <Button type="submit" size="sm" className="h-9 gap-1" disabled={!name.trim()}>
            <Plus className="h-4 w-4" strokeWidth={1.8} />
            添加
          </Button>
        </form>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <SectionCard bodyClassName="px-4 py-3">
            <p className="text-[11px] text-[var(--notes-text-2)]">今天已打卡</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">
              {checkedCount}
              <span className="ml-1 text-[12px] font-normal text-[var(--notes-text-2)]">
                / {total}
              </span>
            </p>
          </SectionCard>
          <SectionCard bodyClassName="px-4 py-3">
            <p className="text-[11px] text-[var(--notes-text-2)]">完成度</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">
              {total > 0 ? Math.round((checkedCount / total) * 100) : 0}
              <span className="ml-0.5 text-[13px] font-normal text-[var(--notes-text-2)]">%</span>
            </p>
          </SectionCard>
        </div>

        <p className="mt-4 text-[12px] leading-relaxed text-[var(--notes-text-2)]">
          左边点圆圈就是今天的打卡，下方细条是最近 14 天的记录；连续天数按昨天有没有打卡顺延。
        </p>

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
      </ThreePane>
    </>
  );
}
