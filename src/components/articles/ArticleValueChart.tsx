'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { ValuePoint } from '@/types';
import { formatINR } from '@/lib/format';

interface ArticleValueChartProps {
  data: ValuePoint[];
  purchasePrice: number;
}

interface TooltipPayload {
  value: number;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
}) {
  if (active && payload && payload.length) {
    return (
      <div
        className="rounded-lg px-3 py-2 text-sm shadow-xl"
        style={{ background: 'var(--base)', border: '1px solid var(--line)' }}
      >
        <p className="mb-1 text-xs" style={{ color: 'var(--muted)' }}>
          {label}
        </p>
        <p className="font-semibold" style={{ color: 'var(--cyan)' }}>
          {formatINR(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
}

function formatYAxis(value: number): string {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(0)}K`;
  return `₹${value}`;
}

export default function ArticleValueChart({ data, purchasePrice }: ArticleValueChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48" style={{ color: 'var(--muted)' }}>
        No price history available
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
        <XAxis
          dataKey="date"
          tick={{ fill: 'var(--muted)', fontSize: 11 }}
          tickLine={false}
          axisLine={{ stroke: 'var(--line)' }}
          tickFormatter={(v: string) => {
            const d = new Date(v);
            return `${d.toLocaleString('default', { month: 'short' })} '${String(d.getFullYear()).slice(2)}`;
          }}
        />
        <YAxis
          tick={{ fill: 'var(--muted)', fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          tickFormatter={formatYAxis}
        />
        <Tooltip content={<CustomTooltip />} />
        <ReferenceLine
          y={purchasePrice}
          stroke="var(--muted)"
          strokeDasharray="4 4"
          label={{
            value: 'Cost',
            fill: 'var(--muted)',
            fontSize: 11,
            position: 'insideTopRight',
          }}
        />
        <Line
          type="monotone"
          dataKey="value"
          stroke="var(--cyan)"
          strokeWidth={2}
          dot={{ fill: 'var(--cyan)', r: 3 }}
          activeDot={{ r: 5, fill: 'var(--cyan)' }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
