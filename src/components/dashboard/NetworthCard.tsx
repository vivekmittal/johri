import Card from '@/components/ui/Card';
import { formatINR } from '@/lib/format';

export default function NetworthCard({
  current_value, valued, pieces,
}: { current_value: number; valued: number; pieces: number }) {
  return (
    <Card>
      <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
        Current Value
      </p>
      <p className="text-3xl font-semibold tracking-tight mb-1" style={{ color: 'var(--text)' }}>
        {formatINR(current_value)}
      </p>
      <p className="text-xs" style={{ color: 'var(--muted)' }}>
        {valued} of {pieces} pieces, at the rates below
      </p>
    </Card>
  );
}
