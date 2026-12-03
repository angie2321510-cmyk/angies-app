import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { BodyInput } from '@/lib/types';

interface BodyFormProps {
  today: string;
  onSubmit: (input: BodyInput) => void;
}

const MEASURES: Array<[keyof Pick<BodyInput, 'waist' | 'hip' | 'thigh' | 'arm'>, string]> = [
  ['waist', '腰围'],
  ['hip', '臀围'],
  ['thigh', '大腿'],
  ['arm', '上臂'],
];

export default function BodyForm({ today, onSubmit }: BodyFormProps) {
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState('');
  const [measures, setMeasures] = useState<Record<string, string>>({
    waist: '',
    hip: '',
    thigh: '',
    arm: '',
  });

  const weightValue = Number(weight);
  const valid = Number.isFinite(weightValue) && weightValue > 0;

  const submit = () => {
    if (!valid) return;
    const parse = (key: string) => {
      const raw = measures[key]?.trim() ?? '';
      if (raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : null;
    };
    onSubmit({
      date,
      weight: Math.round(weightValue * 10) / 10,
      waist: parse('waist'),
      hip: parse('hip'),
      thigh: parse('thigh'),
      arm: parse('arm'),
    });
    setWeight('');
    setMeasures({ waist: '', hip: '', thigh: '', arm: '' });
  };

  return (
    <form
      aria-label="记录体重"
      className="rounded-lg border border-border bg-card p-3"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
    >
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-muted-foreground">日期</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-label="记录日期"
            className="h-9 rounded-md border border-border bg-background px-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-muted-foreground">体重（斤）</span>
          <input
            value={weight}
            onChange={(e) => setWeight(e.target.value.replace(/[^\d.]/g, ''))}
            placeholder="111.0"
            aria-label="体重（斤）"
            inputMode="decimal"
            className="h-9 w-24 rounded-md border border-border bg-background px-2 text-sm tabular-nums"
          />
        </label>
        {MEASURES.map(([key, label]) => (
          <label key={key} className="flex flex-col gap-1">
            <span className="text-[11px] text-muted-foreground">{label}（厘米，可不填）</span>
            <input
              value={measures[key] ?? ''}
              onChange={(e) =>
                setMeasures((prev) => ({
                  ...prev,
                  [key]: e.target.value.replace(/[^\d.]/g, ''),
                }))
              }
              aria-label={`${label}（厘米）`}
              inputMode="decimal"
              className="h-9 w-24 rounded-md border border-border bg-background px-2 text-sm tabular-nums"
            />
          </label>
        ))}
        <Button type="submit" size="sm" className="h-9" disabled={!valid}>
          记下
        </Button>
      </div>
    </form>
  );
}
