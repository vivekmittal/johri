import { ArticleWithValue } from '@/types';
import Header from '@/components/layout/Header';
import ArticlesManager from '@/components/articles/ArticlesManager';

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
      <ArticlesManager initialArticles={articles} />
    </div>
  );
}
