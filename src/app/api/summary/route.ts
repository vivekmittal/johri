import { NextResponse } from 'next/server';
import { getArticles, getPriceHistory } from '@/lib/data';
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
    const [articles, priceHistory] = await Promise.all([
      getArticles(),
      getPriceHistory(),
    ]);

    const latestPrices = getLatestPrices(priceHistory);

    const total_invested = articles.reduce((s, a) => s + a.purchase_price, 0);
    const current_value = articles.reduce(
      (s, a) => s + getArticleValue(a, latestPrices),
      0
    );
    const total_gain_loss = current_value - total_invested;
    const total_gain_loss_pct =
      total_invested > 0 ? (total_gain_loss / total_invested) * 100 : 0;

    // Build XIRR cashflows: negative purchases + positive current value today
    const today = new Date();
    const cashflows = [
      ...articles.map((a) => ({
        date: new Date(a.purchase_date),
        amount: -a.purchase_price,
      })),
      { date: today, amount: current_value },
    ];
    const xirr = computeXIRR(cashflows);

    const metal_distribution = computeMetalDistribution(articles, latestPrices);
    const networth_history = computeNetworthHistory(articles, priceHistory);

    const summary: DashboardSummary = {
      total_invested: Math.round(total_invested),
      current_value: Math.round(current_value),
      total_gain_loss: Math.round(total_gain_loss),
      total_gain_loss_pct: Math.round(total_gain_loss_pct * 100) / 100,
      xirr: xirr !== null ? Math.round(xirr * 10000) / 10000 : null,
      metal_distribution,
      networth_history,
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
