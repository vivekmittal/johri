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
      <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
        Current Value
      </p>
      <p className="text-3xl font-bold mb-3" style={{ color: 'var(--gold)' }}>
        {formatINR(current_value)}
      </p>
      <div className="flex items-center justify-between text-sm">
        <span style={{ color: 'var(--text-secondary)' }}>
          Invested: {formatINR(total_invested)}
        </span>
        <span
          className="font-medium"
          style={{ color: isPositive ? 'var(--green)' : 'var(--red)' }}
        >
          {formatPct(total_gain_loss_pct)}
        </span>
      </div>
      <div
        className="mt-2 text-sm font-medium"
        style={{ color: isPositive ? 'var(--green)' : 'var(--red)' }}
      >
        {isPositive ? '+' : ''}{formatINR(total_gain_loss)} gain/loss
      </div>
    </Card>
  );
}
