import Card from '@/components/ui/Card';
import { formatINR, formatPct } from '@/lib/format';

interface NetworthCardProps {
  current_value: number;
  total_invested: number;
  total_gain_loss: number;
  total_gain_loss_pct: number;
}

export default function NetworthCard({
  current_value,
  total_invested,
  total_gain_loss,
  total_gain_loss_pct,
}: NetworthCardProps) {
  const isPositive = total_gain_loss >= 0;

  return (
    <Card>
      <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
        Current Value
      </p>
      <p className="text-3xl font-semibold tracking-tight mb-3" style={{ color: 'var(--text)' }}>
        {formatINR(current_value)}
      </p>
      <div className="flex items-center justify-between text-sm">
        <span style={{ color: 'var(--muted)' }}>
          Invested: {formatINR(total_invested)}
        </span>
        <span
          className="font-medium"
          style={{ color: isPositive ? 'var(--green)' : 'var(--danger)' }}
        >
          {formatPct(total_gain_loss_pct)}
        </span>
      </div>
      <div
        className="mt-2 text-sm font-medium"
        style={{ color: isPositive ? 'var(--green)' : 'var(--danger)' }}
      >
        {isPositive ? '+' : ''}{formatINR(total_gain_loss)} gain/loss
      </div>
    </Card>
  );
}
