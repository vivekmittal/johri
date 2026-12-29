import { DashboardSummary } from '@/types';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import NetworthCard from '@/components/dashboard/NetworthCard';
import XIRRCard from '@/components/dashboard/XIRRCard';
import NetworthHistoryChart from '@/components/dashboard/NetworthHistoryChart';
import MetalDistributionChart from '@/components/dashboard/MetalDistributionChart';
import RatesUsedCard from '@/components/dashboard/RatesUsedCard';
import { formatINR, formatPct } from '@/lib/format';
import { getSummary } from '@/lib/summary';

// Data is read from the filesystem (the data repo), which Next's cache can't
// track. Render on every request so edits show up without a server restart.
export const dynamic = 'force-dynamic';

export default async function ValuePage() {
  const summary = await getSummary().catch(() => null);

  if (!summary) {
    return (
      <div>
        <Header title="Value" subtitle="What the pieces are worth today, against what was paid" />
        <div
          className="rounded-lg p-8 text-center"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <p style={{ color: 'var(--muted)' }}>
            Unable to load data. Make sure DATA_PATH is configured correctly and contains valid article files.
          </p>
        </div>
      </div>
    );
  }

  const isPositive = summary.total_gain_loss >= 0;
  const { counts } = summary;

  return (
    <div>
      <Header
        title="Value"
        subtitle="What the pieces are worth today, against what was paid"
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <NetworthCard current_value={summary.current_value} valued={counts.valued} pieces={counts.pieces} />

        {/* Invested card */}
        <Card>
          <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
            Total Invested
          </p>
          <p className="text-3xl font-semibold tracking-tight mb-1" style={{ color: 'var(--text)' }}>
            {formatINR(summary.total_invested)}
          </p>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Paid for the {counts.priced} of {counts.pieces} pieces with a purchase price
          </p>
        </Card>

        {/* Gain/Loss card */}
        <Card>
          <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
            Gain / Loss
          </p>
          <p
            className="text-3xl font-semibold tracking-tight mb-1"
            style={{ color: isPositive ? 'var(--green)' : 'var(--danger)' }}
          >
            {isPositive ? '+' : ''}{formatINR(summary.total_gain_loss)}
          </p>
          <p
            className="text-sm font-medium"
            style={{ color: isPositive ? 'var(--green)' : 'var(--danger)' }}
          >
            {formatPct(summary.total_gain_loss_pct)}
          </p>
          <p className="mt-1 text-xs" style={{ color: 'var(--muted)' }}>
            On the {counts.compared} pieces with both a price and a value: {formatINR(summary.compared_value)} now
            against {formatINR(summary.compared_cost)} paid
          </p>
        </Card>

        <XIRRCard xirr={summary.xirr} pieces={counts.xirr} />
      </div>

      <RatesUsedCard rates={summary.rates} counts={counts} />

      {/* Invoice breakdown */}
      <Card className="mb-6">
        <h2 className="mb-4">
          Invoice Coverage
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
              With Invoice
            </p>
            <p className="text-xl font-semibold tracking-tight" style={{ color: 'var(--green)' }}>
              {formatINR(summary.invoice_summary.with_invoice)}
            </p>
          </div>
          <div>
            <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
              No Bill
            </p>
            <p className="text-xl font-semibold tracking-tight" style={{ color: 'var(--danger)' }}>
              {formatINR(summary.invoice_summary.without_invoice)}
            </p>
          </div>
          <div>
            <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
              Not Tagged
            </p>
            <p className="text-xl font-semibold tracking-tight" style={{ color: 'var(--muted)' }}>
              {formatINR(summary.invoice_summary.not_tagged)}
            </p>
          </div>
        </div>
        {/* Progress bar */}
        {summary.current_value > 0 && (
          <div className="mt-4 flex rounded-full overflow-hidden h-2" style={{ background: 'var(--base)' }}>
            {summary.invoice_summary.with_invoice > 0 && (
              <div
                style={{
                  width: `${(summary.invoice_summary.with_invoice / summary.current_value) * 100}%`,
                  background: 'var(--green)',
                }}
              />
            )}
            {summary.invoice_summary.without_invoice > 0 && (
              <div
                style={{
                  width: `${(summary.invoice_summary.without_invoice / summary.current_value) * 100}%`,
                  background: 'var(--danger)',
                }}
              />
            )}
          </div>
        )}
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Networth history — takes 2/3 width */}
        <Card className="xl:col-span-2">
          <h2 className="mb-4">
            Portfolio Value Over Time
          </h2>
          <NetworthHistoryChart data={summary.networth_history} />
          {counts.undated > 0 && (
            <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>
              {counts.undated} pieces have no purchase date and are counted on every day shown.
            </p>
          )}
        </Card>

        {/* Metal distribution — takes 1/3 width */}
        <Card>
          <h2 className="mb-4">
            Metal Distribution
          </h2>
          <MetalDistributionChart data={summary.metal_distribution} />
        </Card>
      </div>
    </div>
  );
}
