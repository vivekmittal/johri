// The portfolio numbers behind the Value page and /api/summary.
import { Article, DashboardSummary, MetalRate, PriceEntry } from '@/types';
import { getArticles, getEnrichedPriceHistory } from './data';
import {
  computeMetalDistribution, computeNetworthHistory, computeXIRR, getArticleValue, getLatestEntries, isDated,
} from './calculator';

const METAL_ORDER = ['GOLD', 'PLATINUM', 'SILVER', 'DIAMOND'];
const STALE_RATE_DAYS = 30;

export function computeSummary(articles: Article[], priceHistory: PriceEntry[], now = new Date()): DashboardSummary {
  const latest = getLatestEntries(priceHistory);
  const prices = new Map([...latest].map(([metal, e]) => [metal, e.price]));
  const rows = articles.map((a) => ({ a, value: getArticleValue(a, prices), cost: a.purchase_price }));
  const sum = (list: typeof rows, key: 'value' | 'cost') => list.reduce((s, r) => s + r[key], 0);

  const valued = rows.filter((r) => r.value > 0);
  const priced = rows.filter((r) => r.cost > 0);
  // Gain compares like with like: only pieces that have both numbers. XIRR also needs a date.
  const both = priced.filter((r) => r.value > 0);
  const dated = both.filter((r) => isDated(r.a));
  const gain = sum(both, 'value') - sum(both, 'cost');
  const xirr = computeXIRR([
    ...dated.map((r) => ({ date: new Date(r.a.purchase_date), amount: -r.cost })),
    { date: now, amount: sum(dated, 'value') },
  ]);

  const invoice_summary = { with_invoice: 0, without_invoice: 0, not_tagged: 0 };
  for (const { a, value } of rows) {
    const val = Math.round(value);
    if (a.invoice === null) invoice_summary.without_invoice += val;
    else if (typeof a.invoice === 'string') invoice_summary.with_invoice += val;
    else invoice_summary.not_tagged += val;
  }

  const metals = new Set([...latest.keys(), ...articles.flatMap((a) => a.metals.map((m) => m.metal as string))]);
  const rank = (m: string) => (METAL_ORDER.indexOf(m) + 1) || METAL_ORDER.length + 1;
  const rates: MetalRate[] = [...metals].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).map((metal) => {
    const e = latest.get(metal);
    if (!e) return { metal, price: null, date: null, source: null, stale: false };
    return {
      metal,
      price: e.price,
      date: e.date.toISOString().slice(0, 10),
      source: e.source,
      stale: now.getTime() - e.date.getTime() > STALE_RATE_DAYS * 86400000,
    };
  });

  return {
    total_invested: Math.round(sum(priced, 'cost')),
    current_value: Math.round(sum(valued, 'value')),
    total_gain_loss: Math.round(gain),
    total_gain_loss_pct: both.length ? Math.round((gain / sum(both, 'cost')) * 10000) / 100 : 0,
    xirr: xirr !== null && Number.isFinite(xirr) ? Math.round(xirr * 10000) / 10000 : null,
    metal_distribution: computeMetalDistribution(articles, prices),
    networth_history: computeNetworthHistory(articles, priceHistory, now),
    invoice_summary,
    counts: {
      pieces: rows.length,
      valued: valued.length,
      priced: priced.length,
      compared: both.length,
      xirr: dated.length,
      undated: articles.filter((a) => !isDated(a)).length,
    },
    compared_value: Math.round(sum(both, 'value')),
    compared_cost: Math.round(sum(both, 'cost')),
    rates,
  };
}

export async function getSummary(): Promise<DashboardSummary> {
  const articles = await getArticles();
  return computeSummary(articles, await getEnrichedPriceHistory(articles));
}
