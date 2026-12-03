import { useState } from 'react';
import { toast } from 'sonner';
import { useAppData } from '@/store/app-data-context';
import { addMeal, removeMeal, updateMeal } from '@/store/mutations';
import {
  KCAL_MAX,
  KCAL_MIN,
  last7DaysKcal,
  mealsBySlot,
  parseKcalTarget,
  readKcalTarget,
  sumMeals,
} from '@/store/selectors';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import EmptyState from '@/components/common/EmptyState';
import ThreePane from '@/components/shell/ThreePane';
import KcalBar from '@/components/charts/KcalBar';
import WeekKcalChart from '@/components/charts/WeekKcalChart';
import FoodSearch from '@/pages/DietPage/components/FoodSearch';
import MealGroup from '@/pages/DietPage/components/MealGroup';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function DietPage() {
  const { data, today, commit } = useAppData();

  const target = readKcalTarget(data.settings);
  const [draftMin, setDraftMin] = useState(String(target.min));
  const [draftMax, setDraftMax] = useState(String(target.max));
  const [targetError, setTargetError] = useState('');

  const intake = sumMeals(data.meals, today);
  const groups = mealsBySlot(data.meals, today);
  const todayCount = Object.values(groups).reduce((acc, list) => acc + list.length, 0);
  const week = last7DaysKcal(data.meals, today);

  const parsedDraft = parseKcalTarget(draftMin, draftMax);
  const canSave =
    draftMin.trim() !== '' &&
    draftMax.trim() !== '' &&
    (parsedDraft === null || parsedDraft.min !== target.min || parsedDraft.max !== target.max);

  const saveTarget = () => {
    const next = parseKcalTarget(draftMin, draftMax);
    if (!next) {
      setTargetError(`填 ${KCAL_MIN}–${KCAL_MAX} 之间，且下限要小于上限`);
      return;
    }
    setTargetError('');
    commit((d) => ({ ...d, settings: { ...d.settings, kcalTarget: next } }));
    setDraftMin(String(next.min));
    setDraftMax(String(next.max));
    toast.success(`每日目标改成 ${next.min}–${next.max} 千卡`);
  };

  const status =
    intake > target.max
      ? { text: `已超出 ${intake - target.max} 千卡`, over: true }
      : intake < target.min
        ? { text: `还能吃 ${target.min - intake} 千卡`, over: false }
        : { text: '在目标区间内', over: false };

  const listHeader = (
    <div className="flex items-baseline justify-between px-0.5">
      <span className="text-[12px] font-semibold text-[var(--notes-text)]">今日记录</span>
      <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">
        {todayCount} 项 · {intake} 千卡
      </span>
    </div>
  );

  return (
    <>
      <ThreePane
        listHeader={listHeader}
        list={
          <div className="notes-enter">
            {todayCount === 0 ? (
              <EmptyState
                title="今天还没有记录"
                description="右侧搜一个食物、填克数，或者直接手动填大卡。"
              />
            ) : (
              <MealGroup
                groups={groups}
                onDelete={(id) => commit((d) => removeMeal(d, id))}
                onUpdateGrams={(id, grams, kcal) =>
                  commit((d) => updateMeal(d, id, { grams, kcal }))
                }
              />
            )}
          </div>
        }
      >
        <PageHeader title="饮食" description={`今日目标 ${target.min}–${target.max} 千卡`} />

        <SectionCard>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] text-[var(--notes-text-2)]">今日已摄入</p>
              <p
                data-testid="intake"
                className="mt-1 text-[30px] font-semibold leading-none tabular-nums text-[var(--notes-text)]"
              >
                {intake}
                <span className="ml-1 text-[13px] font-normal text-[var(--notes-text-2)]">
                  千卡
                </span>
              </p>
            </div>
            <p
              data-status={status.over ? 'over' : 'normal'}
              className={`text-[12px] ${status.over ? 'font-medium text-[var(--warning)]' : 'text-[var(--notes-text-2)]'}`}
            >
              {status.text}
            </p>
          </div>
          <div className="mt-4">
            <KcalBar intake={intake} target={target} />
          </div>
        </SectionCard>

        <div className="mt-4">
          <SectionCard title="每日目标" hint={`${KCAL_MIN}–${KCAL_MAX} 千卡`}>
            <form
              aria-label="设置每日热量目标"
              className="flex flex-wrap items-center gap-2"
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                saveTarget();
              }}
            >
              <Input
                value={draftMin}
                onChange={(e) => {
                  setDraftMin(e.target.value.replace(/[^\d]/g, ''));
                  setTargetError('');
                }}
                inputMode="numeric"
                aria-label="热量下限（千卡）"
                className="h-9 w-20 text-sm tabular-nums"
              />
              <span className="text-[12px] text-[var(--notes-text-2)]">–</span>
              <Input
                value={draftMax}
                onChange={(e) => {
                  setDraftMax(e.target.value.replace(/[^\d]/g, ''));
                  setTargetError('');
                }}
                inputMode="numeric"
                aria-label="热量上限（千卡）"
                className="h-9 w-20 text-sm tabular-nums"
              />
              <span className="text-[12px] text-[var(--notes-text-2)]">千卡</span>
              <Button type="submit" size="sm" className="h-9" disabled={!canSave}>
                保存
              </Button>
              <span className="text-[11px] text-[var(--notes-text-2)]">
                现在 {target.min}–{target.max}，保存后首页和 7 天图一起变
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
          <FoodSearch date={today} onAdd={(input) => commit((d) => addMeal(d, input))} />
        </div>

        <div className="mt-4">
          <SectionCard title="近 7 天" hint={`虚线为上限 ${target.max}`}>
            <WeekKcalChart data={week} max={target.max} />
            <p className="mt-1 text-[11px] text-[var(--notes-text-2)]">
              超过 {target.max} 千卡的那天，柱子会变成暖色。
            </p>
          </SectionCard>
        </div>
      </ThreePane>
    </>
  );
}
