import { NextResponse } from 'next/server';
import { getArticles, getEnrichedPriceHistory } from '@/lib/data';
import {
  getLatestPrices,
  getArticleValue,
  computeXIRR,
  computeNetworthHistory,
  computeMetalDistribution,
} from '@/lib/calculator';
import { DashboardSummary } from '@/types';

export async function GET() {
  try {
    const articles = await getArticles();
    const priceHistory = await getEnrichedPriceHistory(articles);

    const latestPrices = getLatestPrices(priceHistory);

    const total_invested = articles.reduce((s, a) => s + a.purchase_price, 0);
    const current_value = articles.reduce(
      (s, a) => s + getArticleValue(a, latestPrices),
      0
    );
    const total_gain_loss = current_value - total_invested;
    const total_gain_loss_pct =
      total_invested > 0 ? (total_gain_loss / total_invested) * 100 : 0;

    // Build XIRR cashflows: only include articles with a valid purchase price
    // and a computable current value — skip entries that would prevent convergence.
    const today = new Date();
    const xirrArticles = articles.filter(
      (a) => a.purchase_price > 0 && getArticleValue(a, latestPrices) > 0
    );
    const xirrCurrentValue = xirrArticles.reduce(
      (s, a) => s + getArticleValue(a, latestPrices),
      0
    );
    const cashflows = [
      ...xirrArticles.map((a) => ({
        date: new Date(a.purchase_date),
        amount: -a.purchase_price,
      })),
      { date: today, amount: xirrCurrentValue },
    ];
    const xirr = computeXIRR(cashflows);

    const metal_distribution = computeMetalDistribution(articles, latestPrices);
    const networth_history = computeNetworthHistory(articles, priceHistory);

    // Invoice breakdown by current value
    const invoice_summary = { with_invoice: 0, without_invoice: 0, not_tagged: 0 };
    for (const a of articles) {
      const val = Math.round(getArticleValue(a, latestPrices));
      if (a.invoice === null) invoice_summary.without_invoice += val;
      else if (typeof a.invoice === 'string') invoice_summary.with_invoice += val;
      else invoice_summary.not_tagged += val;
    }

    const summary: DashboardSummary = {
      total_invested: Math.round(total_invested),
      current_value: Math.round(current_value),
      total_gain_loss: Math.round(total_gain_loss),
      total_gain_loss_pct: Math.round(total_gain_loss_pct * 100) / 100,
      xirr: xirr !== null ? Math.round(xirr * 10000) / 10000 : null,
      metal_distribution,
      networth_history,
      invoice_summary,
    };

    return NextResponse.json(summary);
  } catch (error) {
    console.error('Error in /api/summary:', error);
    return NextResponse.json(
      { error: 'Failed to compute summary' },
      { status: 500 }
    );
  }
}
