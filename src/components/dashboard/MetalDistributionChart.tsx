'use client';

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { MetalDistribution } from '@/types';
import { formatINR } from '@/lib/format';

const COLORS: Record<string, string> = {
  GOLD: '#C9A84C',
  SILVER: '#A8B4C8',
  PLATINUM: '#7B92B0',
  DIAMOND: '#81D4FA',
};

const DEFAULT_COLORS = ['#C9A84C', '#A8B4C8', '#7B92B0', '#81D4FA', '#80CBC4'];

interface MetalDistributionChartProps {
  data: MetalDistribution[];
}

interface TooltipPayload {
  name: string;
  value: number;
  payload: MetalDistribution;
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) {
  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div
        className="rounded-lg px-3 py-2 text-sm shadow-xl"
        style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}
      >
        <p className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
          {d.metal}
        </p>
        <p style={{ color: 'var(--gold)' }}>{formatINR(d.value)}</p>
        <p style={{ color: 'var(--text-secondary)' }}>{d.percentage}%</p>
      </div>
    );
  }
  return null;
}

export default function MetalDistributionChart({ data }: MetalDistributionChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48" style={{ color: 'var(--text-secondary)' }}>
        No data
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={3}
          dataKey="value"
          nameKey="metal"
        >
          {data.map((entry, index) => (
            <Cell
              key={entry.metal}
              fill={COLORS[entry.metal] || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
            />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          formatter={(value) => (
            <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
