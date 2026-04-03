import { NextResponse } from 'next/server';
import { getArticleById, getPriceHistory } from '@/lib/data';
import {
  getLatestPrices,
  getArticleValue,
  computeArticleValueHistory,
} from '@/lib/calculator';
import { ArticleWithValue } from '@/types';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const [article, priceHistory] = await Promise.all([
      getArticleById(params.id),
      getPriceHistory(),
    ]);

    if (!article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 });
    }

    const latestPrices = getLatestPrices(priceHistory);
    const current_value = Math.round(getArticleValue(article, latestPrices));
    const gain_loss = current_value - article.purchase_price;
    const gain_loss_pct =
      article.purchase_price > 0
        ? Math.round((gain_loss / article.purchase_price) * 10000) / 100
        : 0;

    const articleWithValue: ArticleWithValue = {
      ...article,
      current_value,
      gain_loss,
      gain_loss_pct,
    };

    const history = computeArticleValueHistory(article, priceHistory);

    return NextResponse.json({ article: articleWithValue, history });
  } catch (error) {
    console.error(`Error in /api/articles/${params.id}:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch article' },
      { status: 500 }
    );
  }
}
