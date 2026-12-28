import Header from '@/components/layout/Header';
import ActivityList from '@/components/register/ActivityList';
import { getArticles } from '@/lib/data';
import { getActivity } from '@/lib/activity';

export const dynamic = 'force-dynamic';

export default async function ActivityPage() {
  const articles = await getArticles();
  const names = Object.fromEntries(articles.map((a) => [a.id, a.name]));
  const activity = await getActivity({ limit: 500, names });
  return (
    <div>
      <Header title="Activity" subtitle="Every change recorded in the data repository, newest first" />
      {activity.available ? (
        <ActivityList entries={activity.entries} showAuthor={activity.multipleAuthors} />
      ) : (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          History is not available. The data folder is not a git repository.
        </p>
      )}
    </div>
  );
}
