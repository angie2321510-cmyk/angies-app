import { MEAL_SLOTS } from '@/lib/types';
import type { IMeal } from '@/lib/types';
import MealRow from '@/pages/DietPage/components/MealRow';

interface MealGroupProps {
  groups: Record<string, IMeal[]>;
  onDelete: (id: string) => void;
  onUpdateGrams: (id: string, grams: number, kcal: number) => void;
}

function sumKcal(list: IMeal[]): number {
  return Math.round(list.reduce((acc, m) => acc + m.kcal, 0));
}

export default function MealGroup({ groups, onDelete, onUpdateGrams }: MealGroupProps) {
  return (
    <div className="space-y-3">
      {MEAL_SLOTS.map((slot) => {
        const list = groups[slot] ?? [];
        return (
          <div key={slot} data-slot={slot}>
            <div className="flex items-baseline justify-between border-b border-border/70 pb-1">
              <span className="text-[12px] font-medium text-foreground">
                {slot}
                <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
                  {list.length} 项
                </span>
              </span>
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {sumKcal(list)} 千卡
              </span>
            </div>
            {list.length === 0 ? (
              <p className="py-1.5 text-[11px] text-muted-foreground">还没有记录</p>
            ) : (
              <div className="divide-y divide-border/50">
                {list.map((meal) => (
                  <MealRow
                    key={meal.id}
                    meal={meal}
                    onDelete={() => onDelete(meal.id)}
                    onUpdateGrams={(grams, kcal) => onUpdateGrams(meal.id, grams, kcal)}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
