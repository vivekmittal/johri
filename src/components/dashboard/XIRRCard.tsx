import Card from '@/components/ui/Card';
import { formatXIRR } from '@/lib/format';

interface XIRRCardProps {
  xirr: number | null;
}

export default function XIRRCard({ xirr }: XIRRCardProps) {
  const isPositive = xirr !== null && xirr >= 0;

  return (
    <Card>
      <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
        XIRR (Annualised)
      </p>
      <p
        className="text-3xl font-bold mb-1"
        style={{ color: xirr === null ? 'var(--text-secondary)' : isPositive ? 'var(--green)' : 'var(--red)' }}
      >
        {formatXIRR(xirr)}
      </p>
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
        Extended Internal Rate of Return
      </p>
    </Card>
  );
}
