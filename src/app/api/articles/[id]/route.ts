import { NextResponse } from 'next/server';
import { CommitError } from '@/lib/git';
import { getArticleById, getArticles, getEnrichedPriceHistory, writeArticle, deleteArticle } from '@/lib/data';
import {
  getLatestPrices,
  getArticleValue,
  computeArticleValueHistory,
  computeArticleMetalValueHistory,
  computeArticleMetalValues,
} from '@/lib/calculator';
import { isValidStem } from '@/lib/safe-path';
import { ArticleWithValue } from '@/types';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const [article, articles] = await Promise.all([
      getArticleById(id),
      getArticles(),
    ]);
    const priceHistory = await getEnrichedPriceHistory(articles);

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
    const metalHistory = computeArticleMetalValueHistory(article, priceHistory);
    const metalValues = computeArticleMetalValues(article, latestPrices);

    return NextResponse.json({ article: articleWithValue, history, metalHistory, metalValues });
  } catch (error) {
    console.error(`Error in /api/articles/${id}:`, error);
    return NextResponse.json(
      { error: 'Failed to fetch article' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidStem(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  try {
    const { article } = await request.json();
    const toSave = { ...article, id };
    const saved = await writeArticle(toSave);
    const allArticles = await getArticles();
    const priceHistory = await getEnrichedPriceHistory(allArticles);
    const latestPrices = getLatestPrices(priceHistory);
    const current_value = Math.round(getArticleValue(saved, latestPrices));
    const gain_loss = current_value - saved.purchase_price;
    const gain_loss_pct = saved.purchase_price > 0 ? Math.round((gain_loss / saved.purchase_price) * 10000) / 100 : 0;
    return NextResponse.json({ ...saved, current_value, gain_loss, gain_loss_pct });
  } catch (error) {
    console.error('Error updating article:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Failed to update article' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!isValidStem(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
  try {
    await deleteArticle(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error deleting article:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Failed to delete article' }, { status: 500 });
  }
}
