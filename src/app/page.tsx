import { DashboardSummary } from '@/types';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import NetworthCard from '@/components/dashboard/NetworthCard';
import XIRRCard from '@/components/dashboard/XIRRCard';
import NetworthHistoryChart from '@/components/dashboard/NetworthHistoryChart';
import MetalDistributionChart from '@/components/dashboard/MetalDistributionChart';
import { formatINR, formatPct } from '@/lib/format';

async function getSummary(): Promise<DashboardSummary | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/summary`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function DashboardPage() {
  const summary = await getSummary();

  if (!summary) {
    return (
      <div>
        <Header title="Dashboard" subtitle="Your jewelry portfolio at a glance" />
        <div
          className="rounded-xl p-8 text-center"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <p style={{ color: 'var(--text-secondary)' }}>
            Unable to load data. Make sure DATA_PATH is configured correctly and contains valid article files.
          </p>
        </div>
      </div>
    );
  }

  const isPositive = summary.total_gain_loss >= 0;

  return (
    <div>
      <Header
        title="Dashboard"
        subtitle="Your jewelry portfolio at a glance"
      />

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <NetworthCard
          current_value={summary.current_value}
          total_invested={summary.total_invested}
          total_gain_loss={summary.total_gain_loss}
          total_gain_loss_pct={summary.total_gain_loss_pct}
        />

        {/* Invested card */}
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
            Total Invested
          </p>
          <p className="text-3xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
            {formatINR(summary.total_invested)}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Across all articles
          </p>
        </Card>

        {/* Gain/Loss card */}
        <Card>
          <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
            Gain / Loss
          </p>
          <p
            className="text-3xl font-bold mb-1"
            style={{ color: isPositive ? 'var(--green)' : 'var(--red)' }}
          >
            {isPositive ? '+' : ''}{formatINR(summary.total_gain_loss)}
          </p>
          <p
            className="text-sm font-medium"
            style={{ color: isPositive ? 'var(--green)' : 'var(--red)' }}
          >
            {formatPct(summary.total_gain_loss_pct)}
          </p>
        </Card>

        <XIRRCard xirr={summary.xirr} />
      </div>

      {/* Invoice breakdown */}
      <Card className="mb-6">
        <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
          Invoice Coverage
        </h2>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
              With Invoice
            </p>
            <p className="text-xl font-bold" style={{ color: 'var(--green)' }}>
              {formatINR(summary.invoice_summary.with_invoice)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
              No Bill
            </p>
            <p className="text-xl font-bold" style={{ color: 'var(--red)' }}>
              {formatINR(summary.invoice_summary.without_invoice)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
              Not Tagged
            </p>
            <p className="text-xl font-bold" style={{ color: 'var(--text-secondary)' }}>
              {formatINR(summary.invoice_summary.not_tagged)}
            </p>
          </div>
        </div>
        {/* Progress bar */}
        {summary.current_value > 0 && (
          <div className="mt-4 flex rounded-full overflow-hidden h-2" style={{ background: 'var(--bg-secondary)' }}>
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
                  background: 'var(--red)',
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
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Portfolio Value Over Time
          </h2>
          <NetworthHistoryChart data={summary.networth_history} />
        </Card>

        {/* Metal distribution — takes 1/3 width */}
        <Card>
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
            Metal Distribution
          </h2>
          <MetalDistributionChart data={summary.metal_distribution} />
        </Card>
      </div>
    </div>
  );
}
