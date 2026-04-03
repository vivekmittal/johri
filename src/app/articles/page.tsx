import { ArticleWithValue } from '@/types';
import Header from '@/components/layout/Header';
import ArticleCard from '@/components/articles/ArticleCard';

async function getArticles(): Promise<ArticleWithValue[]> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/articles`,
      { cache: 'no-store' }
    );
    if (!res.ok) return [];
    return res.json();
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

      {articles.length === 0 ? (
        <div
          className="rounded-xl p-8 text-center"
          style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
        >
          <p style={{ color: 'var(--text-secondary)' }}>
            No articles found. Add YAML files to your DATA_PATH/articles/ directory.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
