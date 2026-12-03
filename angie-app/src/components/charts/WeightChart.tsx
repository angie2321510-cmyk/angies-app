import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TARGET_WEIGHT } from '@/store/selectors';
import type { IBodyRecord } from '@/lib/types';

interface WeightChartProps {
  records: IBodyRecord[];
  compact?: boolean;
  /** 目标体重（斤），画一条虚线参考线 */
  target?: number;
}

const LINE_COLOR = '#5D8A72';

export default function WeightChart({
  records,
  compact = false,
  target = TARGET_WEIGHT,
}: WeightChartProps) {
  const data = records.map((r) => ({ date: r.date.slice(5), weight: r.weight }));
  const height = compact ? 56 : 200;

  if (data.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-dashed border-border text-[11px] text-muted-foreground"
        style={{ height }}
      >
        至少记录两条才能看出趋势
      </div>
    );
  }

  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 10, bottom: 0, left: -22 }}>
          {compact ? null : (
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
          )}
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: '#8A8272' }}
            tickLine={false}
            axisLine={false}
            hide={compact}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#8A8272' }}
            tickLine={false}
            axisLine={false}
            width={40}
            domain={['dataMin - 1', 'dataMax + 1']}
            hide={compact}
          />
          {compact ? null : (
            <Tooltip
              formatter={(value: number) => [`${value} 斤`, '体重']}
              labelFormatter={(label: string) => `日期 ${label}`}
              contentStyle={{ fontSize: 12, borderRadius: 6 }}
            />
          )}
          {compact ? null : (
            <ReferenceLine
              y={target}
              stroke="#B4846C"
              strokeDasharray="4 4"
              label={{
                value: String(target),
                position: 'insideBottomRight',
                fontSize: 10,
                fill: '#8A8272',
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="weight"
            stroke={LINE_COLOR}
            strokeWidth={2}
            dot={compact ? false : { r: 2.5, fill: LINE_COLOR }}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
