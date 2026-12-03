import { useState } from 'react';
import { Search, Utensils } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { searchFoods } from '@/lib/food-db';
import { MEAL_SLOTS } from '@/lib/types';
import type { IFoodItem, MealInput, MealSlot } from '@/lib/types';
import { cn } from '@/lib/utils';

interface FoodSearchProps {
  date: string;
  onAdd: (input: MealInput) => void;
}

export default function FoodSearch({ date, onAdd }: FoodSearchProps) {
  const [mode, setMode] = useState<'db' | 'manual'>('db');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState<IFoodItem | null>(null);
  const [grams, setGrams] = useState('100');
  const [slot, setSlot] = useState<MealSlot>('午餐');
  const [manualName, setManualName] = useState('');
  const [manualKcal, setManualKcal] = useState('');

  const results = searchFoods(keyword, 8);
  const gramValue = Number(grams);
  const previewKcal =
    selected && Number.isFinite(gramValue) && gramValue > 0
      ? Math.round((selected.kcalPer100g * gramValue) / 100)
      : 0;
  const manualValue = Number(manualKcal);
  const manualValid = manualName.trim().length > 0 && Number.isFinite(manualValue) && manualValue > 0;

  const reset = () => {
    setSelected(null);
    setKeyword('');
    setGrams('100');
  };

  const addFromDb = () => {
    if (!selected || previewKcal <= 0) return;
    onAdd({
      name: selected.name,
      kcal: previewKcal,
      grams: gramValue,
      slot,
      date,
      source: 'db',
    });
    reset();
  };

  const addManual = () => {
    if (!manualValid) return;
    onAdd({
      name: manualName.trim(),
      kcal: Math.round(manualValue),
      grams: null,
      slot,
      date,
      source: 'manual',
    });
    setManualName('');
    setManualKcal('');
  };

  return (
    <form
      aria-label="添加饮食记录"
      className="rounded-lg border border-border bg-card p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (mode === 'db') addFromDb();
        else addManual();
      }}
      noValidate
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="flex gap-1 rounded-md border border-border p-0.5" role="group" aria-label="录入方式">
          {(
            [
              ['db', '从食物库选'],
              ['manual', '手动填大卡'],
            ] as Array<['db' | 'manual', string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={cn(
                'rounded px-2.5 py-1 text-[11px] transition-colors',
                mode === key
                  ? 'bg-accent font-medium text-accent-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          餐次
          <select
            value={slot}
            onChange={(e) => setSlot(e.target.value as MealSlot)}
            aria-label="餐次"
            className="h-7 rounded border border-border bg-background px-1.5 text-xs text-foreground"
          >
            {MEAL_SLOTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {mode === 'db' ? (
        <>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value);
                setSelected(null);
              }}
              placeholder="搜食物名，例如 米饭 / 鸡胸肉 / 奶茶"
              aria-label="搜索食物"
              className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>

          {selected ? (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-secondary/60 p-2">
              <span className="flex items-center gap-1 text-[12px] font-medium text-foreground">
                <Utensils className="h-3.5 w-3.5 text-primary" />
                {selected.name}
              </span>
              <input
                value={grams}
                onChange={(e) => setGrams(e.target.value.replace(/[^\d.]/g, ''))}
                aria-label="克数"
                inputMode="decimal"
                className="h-7 w-16 rounded border border-border bg-background px-1.5 text-xs tabular-nums"
              />
              <span className="text-[11px] text-muted-foreground">克</span>
              <span className="text-[12px] font-medium tabular-nums text-primary">
                约 {previewKcal} 千卡
              </span>
              <Button type="submit" size="sm" className="ml-auto h-7" disabled={previewKcal <= 0}>
                加入
              </Button>
              <button
                type="button"
                onClick={reset}
                className="text-[11px] text-muted-foreground underline-offset-2 hover:underline"
              >
                重选
              </button>
            </div>
          ) : (
            <ul className="mt-2 max-h-48 overflow-y-auto">
              {results.length === 0 ? (
                <li className="px-1 py-2 text-[11px] text-muted-foreground">
                  没搜到，改用「手动填大卡」。
                </li>
              ) : (
                results.map((food) => (
                  <li key={food.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(food);
                        setKeyword(food.name);
                      }}
                      className="flex w-full items-center justify-between rounded px-1.5 py-1.5 text-left hover:bg-secondary"
                    >
                      <span className="text-[12px] text-foreground">{food.name}</span>
                      <span className="text-[11px] tabular-nums text-muted-foreground">
                        {food.kcalPer100g} 千卡 / 100 克
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          )}
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={manualName}
            onChange={(e) => setManualName(e.target.value)}
            placeholder="食物名"
            aria-label="手动食物名"
            className="h-8 min-w-[120px] flex-1 rounded-md border border-border bg-background px-2.5 text-sm"
          />
          <input
            value={manualKcal}
            onChange={(e) => setManualKcal(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder="总千卡"
            aria-label="手动大卡"
            inputMode="decimal"
            className="h-8 w-24 rounded-md border border-border bg-background px-2.5 text-sm tabular-nums"
          />
          <Button type="submit" size="sm" className="h-8" disabled={!manualValid}>
            加入
          </Button>
        </div>
      )}
    </form>
  );
}
