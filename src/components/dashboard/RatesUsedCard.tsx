import Link from 'next/link';
import { DashboardSummary } from '@/types';
import Card from '@/components/ui/Card';
import { formatDay, formatINR } from '@/lib/format';

const METAL: Record<string, [string, string]> = {
  GOLD: ['Gold 24K', 'per g'],
  PLATINUM: ['Platinum (pure)', 'per g'],
  SILVER: ['Silver', 'per g'],
  DIAMOND: ['Diamond', 'per ct'],
};

// Which price each metal is valued at, and what is left out.
export default function RatesUsedCard({ rates, counts }: Pick<DashboardSummary, 'rates' | 'counts'>) {
  const unvalued = counts.pieces - counts.valued;
  const unpriced = counts.pieces - counts.priced;
  return (
    <Card className="mb-6">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2>Rates used</h2>
        <Link href="/editor" className="text-sm font-medium" style={{ color: 'var(--cyan)' }}>Add a rate</Link>
      </div>
      <ul className="space-y-2">
        {rates.map((r) => {
          const [name, unit] = METAL[r.metal] ?? [r.metal, 'per unit'];
          return (
            <li key={r.metal} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
              <span className="w-32 font-medium">{name}</span>
              {r.price === null ? (
                <span style={{ color: 'var(--amber)' }}>no rate, not valued</span>
              ) : (
                <>
                  <span className="font-mono">{formatINR(r.price)} {unit}</span>
                  <span className="font-mono text-[12px]" style={{ color: 'var(--muted)' }}>{formatDay(r.date!)}</span>
                  <span className="chip">{r.source === 'ledger' ? 'price ledger' : 'estimated from purchases'}</span>
                  {r.stale && <span className="text-[12px]" style={{ color: 'var(--amber)' }}>older than 30 days</span>}
                </>
              )}
            </li>
          );
        })}
      </ul>
      {(unvalued > 0 || unpriced > 0) && (
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px]" style={{ color: 'var(--muted)' }}>
          {unvalued > 0 && (
            <Link href="/articles?attention=not-valued" className="underline underline-offset-2">
              {unvalued} {unvalued === 1 ? 'piece' : 'pieces'} not valued (no weight or no rate)
            </Link>
          )}
          {unpriced > 0 && (
            <Link href="/articles?attention=no-price" className="underline underline-offset-2">
              {unpriced} {unpriced === 1 ? 'piece' : 'pieces'} with no purchase price
            </Link>
          )}
        </p>
      )}
    </Card>
  );
}
