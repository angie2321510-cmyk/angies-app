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
    <div>
      {MEAL_SLOTS.map((slot) => {
        const list = groups[slot] ?? [];
        return (
          <div key={slot} data-slot={slot}>
            <div className="flex items-baseline justify-between border-b border-[var(--notes-sep)] bg-[var(--notes-sidebar)] px-3.5 py-1.5">
              <span className="text-[11px] font-semibold text-[var(--notes-text-2)]">
                {slot}
                <span className="ml-1.5 font-normal tabular-nums">{list.length} 项</span>
              </span>
              <span className="text-[11px] tabular-nums text-[var(--notes-text-2)]">
                {sumKcal(list)} 千卡
              </span>
            </div>
            {list.length === 0 ? (
              <p className="px-3.5 py-2 text-[11px] text-[var(--notes-text-2)]">还没有记录</p>
            ) : (
              list.map((meal) => (
                <MealRow
                  key={meal.id}
                  meal={meal}
                  onDelete={() => onDelete(meal.id)}
                  onUpdateGrams={(grams, kcal) => onUpdateGrams(meal.id, grams, kcal)}
                />
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}
