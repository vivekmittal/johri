import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArticleWithValue, ValuePoint, MetalValuePoint, MetalCurrentValue } from '@/types';
import Header from '@/components/layout/Header';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import ArticleMetalChart from '@/components/articles/ArticleMetalChart';
import ArticleDetailActions from '@/components/articles/ArticleDetailActions';
import { formatINR, formatPct } from '@/lib/format';
import { getArticleById, getArticles, getEnrichedPriceHistory } from '@/lib/data';
import {
  getLatestPrices,
  getArticleValue,
  computeArticleValueHistory,
  computeArticleMetalValueHistory,
  computeArticleMetalValues,
} from '@/lib/calculator';

// Data is read from the filesystem (the data repo), which Next's cache can't
// track. Render on every request so edits show up without a server restart.
export const dynamic = 'force-dynamic';

interface ArticleDetailResponse {
  article: ArticleWithValue;
  history: ValuePoint[];
  metalHistory: MetalValuePoint[];
  metalValues: MetalCurrentValue[];
}

async function getArticleDetail(id: string): Promise<ArticleDetailResponse | null> {
  try {
    const [article, articles] = await Promise.all([getArticleById(id), getArticles()]);
    if (!article) return null;

    const priceHistory = await getEnrichedPriceHistory(articles);
    const latestPrices = getLatestPrices(priceHistory);
    const current_value = Math.round(getArticleValue(article, latestPrices));
    const gain_loss = current_value - article.purchase_price;
    const gain_loss_pct =
      article.purchase_price > 0
        ? Math.round((gain_loss / article.purchase_price) * 10000) / 100
        : 0;

    return {
      article: { ...article, current_value, gain_loss, gain_loss_pct },
      history: computeArticleValueHistory(article, priceHistory),
      metalHistory: computeArticleMetalValueHistory(article, priceHistory),
      metalValues: computeArticleMetalValues(article, latestPrices),
    };
  } catch {
    return null;
  }
}

const METAL_LABELS: Record<string, string> = {
  GOLD: 'Gold',
  SILVER: 'Silver',
  PLATINUM: 'Platinum',
  DIAMOND: 'Diamond',
};

function metalDescription(metal: ArticleWithValue['metals'][number]): string {
  switch (metal.metal) {
    case 'GOLD':
      return `${metal.karat}K, ${metal.weight_grams}g`;
    case 'SILVER':
      return `${metal.weight_grams}g`;
    case 'PLATINUM':
      return `${metal.purity}% purity, ${metal.weight_grams}g`;
    case 'DIAMOND':
      return `${metal.weight_carats} ct${metal.clarity ? `, ${metal.clarity}` : ''}`;
    default:
      return '';
  }
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getArticleDetail(id);

  if (!data) {
    notFound();
  }

  const { article, metalHistory, metalValues } = data;
  const isPositive = article.gain_loss >= 0;

  return (
    <div>
      {/* Back link */}
      <Link
        href="/articles"
        className="inline-flex items-center gap-1.5 text-sm mb-4 transition-colors hover:opacity-80"
        style={{ color: 'var(--text-secondary)' }}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Articles
      </Link>

      <div className="flex items-start justify-between gap-4 mb-4">
        <Header title={article.name} />
        <ArticleDetailActions article={article} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column: photo + info */}
        <div className="space-y-4">
          {/* Photo */}
          <Card className="p-0 overflow-hidden">
            <div
              className="relative h-52 w-full flex items-center justify-center"
              style={{ background: 'var(--bg-secondary)' }}
            >
              {article.photo ? (
                <Image
                  src={`/api/photos/${article.photo}`}
                  alt={article.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 opacity-30">
                  <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={0.8}
                      d="M12 3l2.5 5.5L21 9.5l-4.5 4.5 1 6.5L12 17.5 6.5 20.5l1-6.5L3 9.5l6.5-.5L12 3z"
                    />
                  </svg>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    No photo
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Article info */}
          <Card>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>
              Details
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Type</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {article.type.map((t) => (
                    <Badge key={t} label={t} />
                  ))}
                </div>
              </div>
              {article.location && (
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Location</p>
                  <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-primary)' }}>
                    {article.location}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Purchase Date</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {new Date(article.purchase_date).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Purchase Price</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {formatINR(article.purchase_price)}
                </p>
              </div>
              {'invoice' in article && (
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Invoice</p>
                  <div className="mt-0.5">
                    {typeof article.invoice === 'string' ? (
                      <a href={`/api/invoices/${article.invoice}`} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium transition-opacity hover:opacity-80"
                        style={{ color: 'var(--gold)' }}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        View Invoice
                      </a>
                    ) : article.invoice === null ? (
                      <span className="text-sm" style={{ color: 'var(--red)' }}>No Bill</span>
                    ) : (
                      <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>Not tagged</span>
                    )}
                  </div>
                </div>
              )}
              {article.notes && (
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Notes</p>
                  <p className="text-sm mt-0.5 leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {article.notes}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Metal composition */}
          <Card>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'var(--text-secondary)' }}>
              Metal Composition
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  <th className="pb-2 text-left font-medium text-xs" style={{ color: 'var(--text-secondary)' }}>Metal</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--text-secondary)' }}>Spec</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--text-secondary)' }}>Paid</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--text-secondary)' }}>Now</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--text-secondary)' }}>+/−</th>
                </tr>
              </thead>
              <tbody>
                {article.metals.map((m, i) => {
                  const mv = metalValues[i];
                  const isPos = mv ? mv.gain_loss >= 0 : true;
                  return (
                    <tr key={i} style={{ borderBottom: i < article.metals.length - 1 ? '1px solid var(--border)' : 'none' }}>
                      <td className="py-2" style={{ color: 'var(--text-primary)' }}>
                        {METAL_LABELS[m.metal] || m.metal}
                      </td>
                      <td className="py-2 text-right text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {metalDescription(m)}
                      </td>
                      <td className="py-2 text-right text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {mv?.purchase_price ? formatINR(mv.purchase_price) : '—'}
                      </td>
                      <td className="py-2 text-right text-xs font-medium" style={{ color: 'var(--gold)' }}>
                        {mv ? <span title={`${mv.pct}% of total`}>{formatINR(mv.value)}</span> : '—'}
                      </td>
                      <td className="py-2 text-right text-xs font-medium" style={{ color: isPos ? 'var(--green)' : 'var(--red)' }}>
                        {mv?.purchase_price ? formatPct(mv.gain_loss_pct) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </div>

        {/* Right column: stats + chart */}
        <div className="lg:col-span-2 space-y-4">
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                Current Value
              </p>
              <p className="text-xl font-bold" style={{ color: 'var(--gold)' }}>
                {formatINR(article.current_value)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                Gain / Loss
              </p>
              <p
                className="text-xl font-bold"
                style={{ color: isPositive ? 'var(--green)' : 'var(--red)' }}
              >
                {isPositive ? '+' : ''}{formatINR(article.gain_loss)}
              </p>
            </Card>
            <Card>
              <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>
                Return
              </p>
              <p
                className="text-xl font-bold"
                style={{ color: isPositive ? 'var(--green)' : 'var(--red)' }}
              >
                {formatPct(article.gain_loss_pct)}
              </p>
            </Card>
          </div>

          {/* Per-metal value chart */}
          <Card>
            <h2 className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              Value Over Time
            </h2>
            {article.metals.length > 1 && (
              <p className="text-xs mb-3" style={{ color: 'var(--text-secondary)' }}>
                Each line shows one metal component&apos;s contribution
              </p>
            )}
            <ArticleMetalChart data={metalHistory} purchasePrice={article.purchase_price} />
          </Card>
        </div>
      </div>
    </div>
  );
}
