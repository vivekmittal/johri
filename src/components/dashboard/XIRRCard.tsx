import Card from '@/components/ui/Card';
import { formatXIRR } from '@/lib/format';

interface XIRRCardProps {
  xirr: number | null;
}

export default function XIRRCard({ xirr }: XIRRCardProps) {
  const isPositive = xirr !== null && xirr >= 0;

  return (
    <Card>
      <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
        XIRR (Annualised)
      </p>
      <p
        className="text-3xl font-semibold tracking-tight mb-1"
        style={{ color: xirr === null ? 'var(--muted)' : isPositive ? 'var(--green)' : 'var(--danger)' }}
      >
        {formatXIRR(xirr)}
      </p>
      <p className="text-xs" style={{ color: 'var(--muted)' }}>
        Extended Internal Rate of Return
      </p>
    </Card>
  );
}
