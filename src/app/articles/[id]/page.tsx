import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArticleWithValue, MetalValuePoint, MetalCurrentValue } from '@/types';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import ArticleMetalChart from '@/components/articles/ArticleMetalChart';
import ArticleDetailActions from '@/components/articles/ArticleDetailActions';
import { formatINR, formatPct } from '@/lib/format';
import ActivityList from '@/components/register/ActivityList';
import { getActivity } from '@/lib/activity';
import { metalSummary } from '@/lib/register';
import { getArticleById, getArticles, getEnrichedPriceHistory, getLocations, getLocationKinds } from '@/lib/data';
import Trail from '@/components/register/Trail';
import { buildTrail } from '@/lib/flows';
import { getTallies } from '@/lib/tally';
import { visitsByPiece } from '@/lib/tally-calc';
import LocalTime, { TallyDate } from '@/components/ui/LocalTime';
import LocationChip from '@/components/ui/LocationChip';
import { inferKind } from '@/lib/locations';
import {
  getLatestPrices,
  getArticleValue,
  computeArticleMetalValueHistory,
  computeArticleMetalValues,
  isDated,
} from '@/lib/calculator';

// Data is read from the filesystem (the data repo), which Next's cache can't
// track. Render on every request so edits show up without a server restart.
export const dynamic = 'force-dynamic';

interface ArticleDetailResponse {
  article: ArticleWithValue;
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
  const activity = await getActivity({ limit: 100, articleId: article.id, names: { [article.id]: article.name } });
  const isPositive = article.gain_loss >= 0;
  // Gain needs both a price paid and a value.
  const comparable = article.purchase_price > 0 && article.current_value > 0;
  const gainColor = !comparable ? 'var(--muted)' : isPositive ? 'var(--green)' : 'var(--danger)';
  const locationNames = await getLocations().catch(() => [] as string[]);
  const kinds = await getLocationKinds(locationNames);
  const trail = buildTrail(
    activity.entries.flatMap((e) => e.moves.filter((m) => m.id === article.id)),
    article.purchase_date, article.location,
  );
  const visits = visitsByPiece(await getTallies()).get(article.id) ?? [];
  const lastSeen = visits.find((v) => v.result === 'present')?.date;

  return (
    <div>
      {/* Back link */}
      <Link
        href="/articles"
        className="inline-flex items-center gap-1.5 text-sm mb-4 transition-colors hover:opacity-80"
        style={{ color: 'var(--muted)' }}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Articles
      </Link>

      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="mb-4">
          <h1>{article.name}</h1>
          <p className="mt-2 text-sm" style={{ color: 'var(--muted)' }}>
            <span style={{ color: article.location ? 'var(--cyan)' : undefined }}>{article.location || 'No location'}</span>
            {metalSummary(article) ? ` · ${metalSummary(article)}` : ''}
          </p>
        </div>
        <ArticleDetailActions article={article} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column: photo + info */}
        <div className="space-y-4">
          {/* Photo */}
          <Card className="p-0 overflow-hidden">
            <div
              className="relative h-52 w-full flex items-center justify-center"
              style={{ background: 'var(--base)' }}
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
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>
                    No photo
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Article info */}
          <Card>
            <h3 className="eyebrow mb-3" style={{ color: 'var(--muted)' }}>
              Details
            </h3>
            <div className="space-y-3">
              <div>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Type</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {article.type.map((t) => (
                    <Badge key={t} label={t} />
                  ))}
                </div>
              </div>
              {article.location && (
                <div>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>Location</p>
                  <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text)' }}>
                    {article.location}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Purchase Date</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text)' }}>
                  {isDated(article) ? new Date(article.purchase_date).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  }) : 'Not recorded'}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Purchase Price</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: 'var(--text)' }}>
                  {formatINR(article.purchase_price)}
                </p>
              </div>
              {'invoice' in article && (
                <div>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>Invoice</p>
                  <div className="mt-0.5">
                    {typeof article.invoice === 'string' ? (
                      <a href={`/api/invoices/${article.invoice}`} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium transition-opacity hover:opacity-80"
                        style={{ color: 'var(--cyan)' }}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        View Invoice
                      </a>
                    ) : article.invoice === null ? (
                      <span className="text-sm" style={{ color: 'var(--danger)' }}>No Bill</span>
                    ) : (
                      <span className="text-sm" style={{ color: 'var(--muted)' }}>Not tagged</span>
                    )}
                  </div>
                </div>
              )}
              {article.notes && (
                <div>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>Notes</p>
                  <p className="text-sm mt-0.5 leading-relaxed" style={{ color: 'var(--text)' }}>
                    {article.notes}
                  </p>
                </div>
              )}
            </div>
          </Card>

          {/* Metal composition */}
          <Card>
            <h3 className="eyebrow mb-3" style={{ color: 'var(--muted)' }}>
              Metal Composition
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--line)' }}>
                  <th className="pb-2 text-left font-medium text-xs" style={{ color: 'var(--muted)' }}>Metal</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--muted)' }}>Spec</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--muted)' }}>Paid</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--muted)' }}>Now</th>
                  <th className="pb-2 text-right font-medium text-xs" style={{ color: 'var(--muted)' }}>+/−</th>
                </tr>
              </thead>
              <tbody>
                {article.metals.map((m, i) => {
                  const mv = metalValues[i];
                  const isPos = mv ? mv.gain_loss >= 0 : true;
                  return (
                    <tr key={i} style={{ borderBottom: i < article.metals.length - 1 ? '1px solid var(--line)' : 'none' }}>
                      <td className="py-2" style={{ color: 'var(--text)' }}>
                        {METAL_LABELS[m.metal] || m.metal}
                      </td>
                      <td className="py-2 text-right text-xs" style={{ color: 'var(--muted)' }}>
                        {metalDescription(m)}
                      </td>
                      <td className="py-2 text-right text-xs" style={{ color: 'var(--muted)' }}>
                        {mv?.purchase_price ? formatINR(mv.purchase_price) : '—'}
                      </td>
                      <td className="py-2 text-right text-xs font-medium" style={{ color: 'var(--cyan)' }}>
                        {mv ? <span title={`${mv.pct}% of total`}>{formatINR(mv.value)}</span> : '—'}
                      </td>
                      <td className="py-2 text-right text-xs font-medium" style={{ color: isPos ? 'var(--green)' : 'var(--danger)' }}>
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
          {/* Trail */}
          <Card>
            <h2 className="mb-4">Trail</h2>
            <Trail stops={trail} kinds={kinds} />
            {article.location && (
              <p className="mt-4 font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                {lastSeen ? <>last seen in a tally on <LocalTime iso={lastSeen} short /></> : visits.length ? 'never seen in a tally' : 'never tallied'}
              </p>
            )}
          </Card>

          {/* Tallies */}
          <Card>
            <h2 className="mb-4">Tally history</h2>
            {visits.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>This piece has not been listed in any tally yet.</p>
            ) : (
              <ol className="space-y-2">
                {visits.map((v, i) => (
                  <li key={`${v.date}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border px-3 py-2.5"
                    style={{ borderColor: v.result === 'present' ? 'var(--line)' : 'var(--danger)' }}>
                    <span className="w-28"><TallyDate iso={v.date} /></span>
                    <LocationChip name={v.location} kind={kinds[v.location] ?? inferKind(v.location)} />
                    <span className="chip" style={{ color: v.result === 'present' ? 'var(--green)' : 'var(--danger)' }}>{v.result}</span>
                    {v.note && <span className="basis-full text-[13px]" style={{ color: 'var(--muted)' }}>{v.note}</span>}
                  </li>
                ))}
              </ol>
            )}
          </Card>

          {/* History */}
          <Card>
            <h2 className="mb-4">History</h2>
            {activity.available ? (
              <ActivityList compact entries={activity.entries} showAuthor={activity.multipleAuthors} hidePieces kinds={kinds} photos={article.photo ? { [article.id]: article.photo } : {}} />
            ) : (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>History is not available.</p>
            )}
          </Card>

          {/* Value, secondary */}
          <p className="eyebrow pt-2">Value</p>
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
                Current Value
              </p>
              <p className="font-mono text-base">
                {formatINR(article.current_value)}
              </p>
            </Card>
            <Card>
              <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
                Gain / Loss
              </p>
              <p
                className="font-mono text-base"
                style={{ color: gainColor }}
              >
                {comparable ? `${isPositive ? '+' : ''}${formatINR(article.gain_loss)}` : '—'}
              </p>
            </Card>
            <Card>
              <p className="eyebrow mb-1" style={{ color: 'var(--muted)' }}>
                Return
              </p>
              <p
                className="font-mono text-base"
                style={{ color: gainColor }}
              >
                {comparable ? formatPct(article.gain_loss_pct) : '—'}
              </p>
            </Card>
          </div>

          {/* Per-metal value chart */}
          <Card>
            <h2 className="text-sm font-semibold mb-1" style={{ color: 'var(--text)' }}>
              Value Over Time
            </h2>
            {!isDated(article) && (
              <p className="text-xs mb-1" style={{ color: 'var(--muted)' }}>
                No purchase date, so it is shown across the whole price history
              </p>
            )}
            {article.metals.length > 1 && (
              <p className="text-xs mb-3" style={{ color: 'var(--muted)' }}>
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
