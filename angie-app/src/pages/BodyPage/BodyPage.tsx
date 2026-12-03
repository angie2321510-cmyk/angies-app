import { useState } from 'react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { removeBodyRecord, upsertBodyRecord } from '@/store/mutations';
import {
  TARGET_WEIGHT_MAX,
  TARGET_WEIGHT_MIN,
  bodyStats,
  parseTargetWeight,
  readTargetWeight,
  weightSeries,
} from '@/store/selectors';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import StatCard from '@/components/common/StatCard';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import ThreePane from '@/components/shell/ThreePane';
import WeightChart from '@/components/charts/WeightChart';
import BodyForm from '@/pages/BodyPage/components/BodyForm';
import BodyHistory from '@/pages/BodyPage/components/BodyHistory';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { BodyInput, IBodyRecord } from '@/lib/types';

export default function BodyPage() {
  const { data, today, commit } = useAppData();
  const [pendingInput, setPendingInput] = useState<BodyInput | null>(null);
  const [pendingDelete, setPendingDelete] = useState<IBodyRecord | null>(null);

  const target = readTargetWeight(data.settings);
  const [draftTarget, setDraftTarget] = useState(String(target));
  const [targetError, setTargetError] = useState('');

  const stats = bodyStats(data.bodyRecords, today, target);
  const series = weightSeries(data.bodyRecords, today, 30);

  const parsedDraft = parseTargetWeight(draftTarget);
  /** 空着或没改动就不用点；填了非法值仍允许点，好让提示出来 */
  const canSaveTarget = draftTarget.trim() !== '' && parsedDraft !== target;

  const saveTarget = () => {
    const next = parseTargetWeight(draftTarget);
    if (next === null) {
      setTargetError(`填 ${TARGET_WEIGHT_MIN}–${TARGET_WEIGHT_MAX} 之间的数字`);
      return;
    }
    setTargetError('');
    commit((d) => ({ ...d, settings: { ...d.settings, targetWeight: next } }));
    setDraftTarget(String(next));
    toast.success(`目标改成 ${next} 斤`);
  };

  const handleSubmit = (input: BodyInput) => {
    const exists = data.bodyRecords.some((r) => r.date === input.date);
    if (exists) {
      setPendingInput(input);
      return;
    }
    commit((d) => upsertBodyRecord(d, input));
    toast.success('已记录');
  };

  const gapText =
    stats.gapToTarget === null
      ? '—'
      : stats.gapToTarget > 0
        ? `还差 ${stats.gapToTarget} 斤`
        : stats.gapToTarget === 0
          ? '刚好达标'
          : `已低于目标 ${Math.abs(stats.gapToTarget)} 斤`;

  const weekText =
    stats.weekDelta === null
      ? '记录不足 7 天'
      : stats.weekDelta === 0
        ? '与 7 天前持平'
        : `${stats.weekDelta > 0 ? '+' : '-'}${Math.abs(stats.weekDelta)} 斤`;

  const listHeader = (
    <div className="flex items-baseline justify-between px-0.5">
      <span className="text-[12px] font-semibold text-[var(--notes-text)]">历史记录</span>
      <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">
        {data.bodyRecords.length ? `${data.bodyRecords.length} 条` : '暂无'}
      </span>
    </div>
  );

  return (
    <>
      <ThreePane
        listHeader={listHeader}
        list={
          <div className="notes-enter" data-region="body-history">
            {data.bodyRecords.length === 0 ? (
              <EmptyState title="还没有记录" description="右侧称完顺手记一下，之后再回来看趋势。" />
            ) : (
              <BodyHistory records={data.bodyRecords} onDelete={setPendingDelete} />
            )}
          </div>
        }
      >
        <PageHeader title="身体" description={`目标 ${target} 斤，只看趋势，不追单日波动`} />

        <div className="grid grid-cols-2 gap-3">
          <StatCard label="当前体重" value={stats.current === null ? '—' : `${stats.current} 斤`} />
          <StatCard label="距目标" value={gapText} />
          <div className="col-span-2">
            <StatCard label="近 7 天变化" value={weekText} />
          </div>
        </div>

        <div className="mt-4">
          <SectionCard title="目标体重" hint={`${TARGET_WEIGHT_MIN}–${TARGET_WEIGHT_MAX} 斤`}>
            <form
              aria-label="设置目标体重"
              className="flex flex-wrap items-center gap-2"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                saveTarget();
              }}
            >
              <Input
                value={draftTarget}
                onChange={(e) => {
                  setDraftTarget(e.target.value.replace(/[^\d.]/g, ''));
                  setTargetError('');
                }}
                inputMode="decimal"
                aria-label="目标体重（斤）"
                aria-invalid={targetError ? true : undefined}
                className="h-9 w-24 text-sm tabular-nums"
              />
              <span className="text-[12px] text-[var(--notes-text-2)]">斤</span>
              <Button
                type="submit"
                size="sm"
                className="h-9 gap-1"
                disabled={!canSaveTarget}
              >
                保存
              </Button>
              <span className="text-[11px] text-[var(--notes-text-2)]">
                现在 {target} 斤，保存后首页和趋势图一起变
              </span>
            </form>
            {targetError ? (
              <p role="alert" className="mt-2 text-[11px] text-[#C0392B]">
                {targetError}
              </p>
            ) : null}
          </SectionCard>
        </div>

        <div className="mt-4">
          <BodyForm today={today} onSubmit={handleSubmit} />
        </div>

        <div className="mt-4">
          <SectionCard title="近 30 天体重" hint={`虚线为 ${target} 斤目标`}>
            <WeightChart records={series} target={target} />
          </SectionCard>
        </div>

        <ConfirmDialog
          open={pendingInput !== null}
          title="这天已经记过了"
          description="再记一次会覆盖原来的体重和围度，要继续吗？"
          confirmLabel="覆盖"
          onConfirm={() => {
            if (pendingInput) {
              commit((d) => upsertBodyRecord(d, pendingInput));
              toast.success('已覆盖这天的记录');
            }
          }}
          onClose={() => setPendingInput(null)}
        />

        <ConfirmDialog
          open={pendingDelete !== null}
          title="删除这条记录？"
          description={
            pendingDelete ? `${pendingDelete.date} · ${pendingDelete.weight} 斤` : undefined
          }
          confirmLabel="删除"
          onConfirm={() => {
            if (pendingDelete) commit((d) => removeBodyRecord(d, pendingDelete.id));
          }}
          onClose={() => setPendingDelete(null)}
        />
      </ThreePane>
    </>
  );
}
