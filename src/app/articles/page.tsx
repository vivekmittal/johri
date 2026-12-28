import { ArticleWithValue } from '@/types';
import Header from '@/components/layout/Header';
import ArticlesManager from '@/components/articles/ArticlesManager';
import { getArticles as fetchArticles, getEnrichedPriceHistory } from '@/lib/data';
import { getLatestPrices, getArticleValue } from '@/lib/calculator';

// Data is read from the filesystem (the data repo), which Next's cache can't
// track. Render on every request so edits show up without a server restart.
export const dynamic = 'force-dynamic';

async function getArticles(): Promise<ArticleWithValue[]> {
  try {
    const articles = await fetchArticles();
    const priceHistory = await getEnrichedPriceHistory(articles);
    const latestPrices = getLatestPrices(priceHistory);

    return articles.map((article) => {
      const current_value = Math.round(getArticleValue(article, latestPrices));
      const gain_loss = current_value - article.purchase_price;
      const gain_loss_pct =
        article.purchase_price > 0
          ? Math.round((gain_loss / article.purchase_price) * 10000) / 100
          : 0;
      return { ...article, current_value, gain_loss, gain_loss_pct };
    });
  } catch {
    return [];
  }
}

export default async function ArticlesPage() {
  const articles = await getArticles();

  return (
    <div>
      <Header
        title="Articles"
        subtitle={`${articles.length} piece${articles.length !== 1 ? 's' : ''} in your collection`}
      />
      <ArticlesManager initialArticles={articles} />
    </div>
  );
}
