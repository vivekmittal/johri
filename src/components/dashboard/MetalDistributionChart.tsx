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
  GOLD: '#ffcc87',
  SILVER: '#a0acc2',
  PLATINUM: '#bbabfc',
  DIAMOND: '#83e5f5',
};

const DEFAULT_COLORS = ['#ffcc87', '#a0acc2', '#bbabfc', '#83e5f5', '#a4e4b9'];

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
        style={{ background: 'var(--base)', border: '1px solid var(--line)' }}
      >
        <p className="font-semibold mb-1" style={{ color: 'var(--text)' }}>
          {d.metal}
        </p>
        <p style={{ color: 'var(--cyan)' }}>{formatINR(d.value)}</p>
        <p style={{ color: 'var(--muted)' }}>{d.percentage}%</p>
      </div>
    );
  }
  return null;
}

export default function MetalDistributionChart({ data }: MetalDistributionChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48" style={{ color: 'var(--muted)' }}>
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
            <span style={{ color: 'var(--muted)', fontSize: '12px' }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
