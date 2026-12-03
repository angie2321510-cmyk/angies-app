import { useAppData } from '@/store/app-data-context';
import { addMeal, removeMeal, updateMeal } from '@/store/mutations';
import { TargetKcal, last7DaysKcal, mealsBySlot, sumMeals } from '@/store/selectors';
import PageHeader from '@/components/common/PageHeader';
import SectionCard from '@/components/common/SectionCard';
import EmptyState from '@/components/common/EmptyState';
import KcalBar from '@/components/charts/KcalBar';
import WeekKcalChart from '@/components/charts/WeekKcalChart';
import FoodSearch from '@/pages/DietPage/components/FoodSearch';
import MealGroup from '@/pages/DietPage/components/MealGroup';

export default function DietPage() {
  const { data, today, commit } = useAppData();

  const intake = sumMeals(data.meals, today);
  const groups = mealsBySlot(data.meals, today);
  const todayCount = Object.values(groups).reduce((acc, list) => acc + list.length, 0);
  const week = last7DaysKcal(data.meals, today);

  const status =
    intake > TargetKcal.max
      ? { text: `已超出 ${intake - TargetKcal.max} 千卡`, over: true }
      : intake < TargetKcal.min
        ? { text: `还能吃 ${TargetKcal.min - intake} 千卡`, over: false }
        : { text: '在目标区间内', over: false };

  return (
    <>
      <PageHeader title="饮食" description={`今日目标 ${TargetKcal.min}–${TargetKcal.max} 千卡`} />

      <SectionCard>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] text-muted-foreground">今日已摄入</p>
            <p
              data-testid="intake"
              className="mt-1 text-[30px] font-semibold leading-none tabular-nums text-foreground"
            >
              {intake}
              <span className="ml-1 text-[13px] font-normal text-muted-foreground">千卡</span>
            </p>
          </div>
          <p
            data-status={status.over ? 'over' : 'normal'}
            className={`text-[12px] ${status.over ? 'font-medium text-warning' : 'text-muted-foreground'}`}
          >
            {status.text}
          </p>
        </div>
        <div className="mt-4">
          <KcalBar intake={intake} />
        </div>
      </SectionCard>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,330px)]">
        <div className="min-w-0 space-y-4">
          <FoodSearch date={today} onAdd={(input) => commit((d) => addMeal(d, input))} />

          <SectionCard title="今日记录" hint={`${todayCount} 项`} bodyClassName="p-3">
            {todayCount === 0 ? (
              <EmptyState
                title="今天还没有记录"
                description="搜一个食物、填克数，或者直接手动填大卡。"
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
          </SectionCard>
        </div>

        <SectionCard title="近 7 天" hint="虚线为上限 1450">
          <WeekKcalChart data={week} />
          <p className="mt-1 text-[11px] text-muted-foreground">
            超过 1450 千卡的那天，柱子会变成暖色。
          </p>
        </SectionCard>
      </div>
    </>
  );
}
