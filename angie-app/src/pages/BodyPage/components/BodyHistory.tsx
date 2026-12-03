import { Trash2 } from 'lucide-react';
import type { IBodyRecord } from '@/lib/types';

interface BodyHistoryProps {
  records: IBodyRecord[];
  onDelete: (record: IBodyRecord) => void;
}

const measurePairs: Array<[keyof IBodyRecord, string]> = [
  ['waist', '腰'],
  ['hip', '臀'],
  ['thigh', '大腿'],
  ['arm', '上臂'],
];

function fmtDate(date: string): string {
  const [, m, d] = date.split('-');
  return `${Number(m)}月${Number(d)}日`;
}

export default function BodyHistory({ records, onDelete }: BodyHistoryProps) {
  const sorted = records.slice().sort((a, b) => b.date.localeCompare(a.date));

  return (
    <ul data-region="body-history" className="divide-y divide-border">
      {sorted.map((record) => {
        const measures = measurePairs
          .filter(([key]) => typeof record[key] === 'number')
          .map(([key, label]) => `${label} ${record[key]}`)
          .join(' · ');

        return (
          <li key={record.id} className="group flex items-center gap-3 py-2 first:pt-0 last:pb-0">
            <span className="w-16 shrink-0 text-[11px] text-muted-foreground">
              {fmtDate(record.date)}
            </span>
            <span className="w-16 shrink-0 text-sm font-medium tabular-nums text-foreground">
              {record.weight} 斤
            </span>
            <span className="flex-1 truncate text-[11px] text-muted-foreground">
              {measures || '未记录围度'}
            </span>
            <button
              type="button"
              onClick={() => onDelete(record)}
              aria-label={`删除 ${fmtDate(record.date)} 的记录`}
              className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus:opacity-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
