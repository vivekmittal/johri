'use client';

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ReferenceLine, ResponsiveContainer,
} from 'recharts';
import { MetalValuePoint } from '@/types';
import { formatINR } from '@/lib/format';

const METAL_COLORS: Record<string, string> = {
  GOLD:     '#ffcc87',
  SILVER:   '#a0acc2',
  PLATINUM: '#bbabfc',
  DIAMOND:  '#83e5f5',
};

// Derive a base color from a label like "Gold 22K" or "Diamond (VVS)"
function colorFor(label: string): string {
  const upper = label.toUpperCase();
  for (const key of Object.keys(METAL_COLORS)) {
    if (upper.startsWith(key)) return METAL_COLORS[key];
  }
  return '#bbabfc';
}

interface Props {
  data: MetalValuePoint[];
  purchasePrice: number;
}

function formatYAxis(v: number): string {
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000)   return `₹${(v / 1000).toFixed(0)}K`;
  return `₹${v}`;
}

export default function ArticleMetalChart({ data, purchasePrice }: Props) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48" style={{ color: 'var(--muted)' }}>
        No price history available
      </div>
    );
  }

  // Collect all metal keys (everything except 'date' and 'total')
  const metalKeys = Object.keys(data[0]).filter((k) => k !== 'date' && k !== 'total');
  const multiMetal = metalKeys.length > 1;

  return (
    <ResponsiveContainer width="100%" height={280}>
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
        <Tooltip
          contentStyle={{ background: 'var(--base)', border: '1px solid var(--line)', borderRadius: 8 }}
          labelStyle={{ color: 'var(--muted)', fontSize: 11, marginBottom: 4 }}
          formatter={(value, name) => [typeof value === 'number' ? formatINR(value) : String(value), String(name)]}
        />
        {multiMetal && (
          <Legend
            formatter={(value) => (
              <span style={{ color: 'var(--muted)', fontSize: 12 }}>{value}</span>
            )}
          />
        )}
        <ReferenceLine
          y={purchasePrice}
          stroke="var(--muted)"
          strokeDasharray="4 4"
          label={{ value: 'Cost', fill: 'var(--muted)', fontSize: 11, position: 'insideTopRight' }}
        />
        {multiMetal
          ? metalKeys.map((key) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                name={key}
                stroke={colorFor(key)}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            ))
          : (
            <Line
              type="monotone"
              dataKey={metalKeys[0]}
              stroke="var(--cyan)"
              strokeWidth={2}
              dot={{ fill: 'var(--cyan)', r: 3 }}
              activeDot={{ r: 5, fill: 'var(--cyan)' }}
            />
          )
        }
      </LineChart>
    </ResponsiveContainer>
  );
}
