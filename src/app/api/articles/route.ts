import { NextResponse } from 'next/server';
import { CommitError } from '@/lib/git';
import { getArticles, getEnrichedPriceHistory, writeArticle } from '@/lib/data';
import { getLatestPrices, getArticleValue } from '@/lib/calculator';
import { ArticleWithValue } from '@/types';

export async function GET() {
  try {
    const articles = await getArticles();
    const priceHistory = await getEnrichedPriceHistory(articles);
    const latestPrices = getLatestPrices(priceHistory);

    const articlesWithValue: ArticleWithValue[] = articles.map((article) => {
      const current_value = Math.round(getArticleValue(article, latestPrices));
      const gain_loss = current_value - article.purchase_price;
      const gain_loss_pct =
        article.purchase_price > 0
          ? Math.round((gain_loss / article.purchase_price) * 10000) / 100
          : 0;
      return {
        ...article,
        current_value,
        gain_loss,
        gain_loss_pct,
      };
    });

    return NextResponse.json(articlesWithValue);
  } catch (error) {
    console.error('Error in /api/articles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch articles' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { article } = await request.json();
    const saved = await writeArticle(article);
    const allArticles = await getArticles();
    const priceHistory = await getEnrichedPriceHistory(allArticles);
    const latestPrices = getLatestPrices(priceHistory);
    const current_value = Math.round(getArticleValue(saved, latestPrices));
    const gain_loss = current_value - saved.purchase_price;
    const gain_loss_pct = saved.purchase_price > 0 ? Math.round((gain_loss / saved.purchase_price) * 10000) / 100 : 0;
    return NextResponse.json({ ...saved, current_value, gain_loss, gain_loss_pct }, { status: 201 });
  } catch (error) {
    console.error('Error creating article:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Failed to create article' }, { status: 500 });
  }
}
