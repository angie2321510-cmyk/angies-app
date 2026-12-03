import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TargetKcal } from '@/store/selectors';

interface WeekKcalChartProps {
  data: { date: string; kcal: number }[];
  /** 每日上限（千卡），超了柱子变暖色 */
  max?: number;
}

const BAR_COLOR = '#5D8A72';
const OVER_COLOR = '#B4846C';

export default function WeekKcalChart({ data, max = TargetKcal.max }: WeekKcalChartProps) {
  const chartData = data.map((d) => ({ ...d, label: d.date.slice(5) }));

  return (
    <div className="h-[180px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#8A8272' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: '#8A8272' }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip
            formatter={(value: number) => [`${Math.round(value)} 千卡`, '摄入']}
            labelFormatter={(label: string) => `日期 ${label}`}
            contentStyle={{ fontSize: 12, borderRadius: 6 }}
          />
          <ReferenceLine
            y={max}
            stroke="#B4846C"
            strokeDasharray="4 4"
            label={{
              value: String(max),
              position: 'insideTopRight',
              fontSize: 10,
              fill: '#8A8272',
            }}
          />
          <Bar dataKey="kcal" radius={[3, 3, 0, 0]} maxBarSize={26}>
            {chartData.map((d) => (
              <Cell key={d.date} fill={d.kcal > max ? OVER_COLOR : BAR_COLOR} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
