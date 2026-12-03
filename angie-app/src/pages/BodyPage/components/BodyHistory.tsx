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
    <ul>
      {sorted.map((record) => {
        const measures = measurePairs
          .filter(([key]) => typeof record[key] === 'number')
          .map(([key, label]) => `${label} ${record[key]}`)
          .join(' · ');

        return (
          <li key={record.id} className="notes-list-row group flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="notes-row-title tabular-nums">{record.weight} 斤</p>
              <p className="mt-0.5 truncate text-[11px] text-[var(--notes-text-2)]">
                <span>{fmtDate(record.date)}</span>
                <span> · </span>
                <span>{measures || '未记录围度'}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDelete(record)}
              aria-label={`删除 ${fmtDate(record.date)} 的记录`}
              className="shrink-0 rounded p-1 text-[var(--notes-text-2)] opacity-0 transition-opacity hover:text-[var(--destructive)] group-hover:opacity-100 focus:opacity-100"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
