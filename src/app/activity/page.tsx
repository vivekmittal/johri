import Header from '@/components/layout/Header';
import ActivityList from '@/components/register/ActivityList';
import { getActivity } from '@/lib/activity';
import { loadPieceData } from '@/lib/pieces';

export const dynamic = 'force-dynamic';

export default async function ActivityPage() {
  const d = await loadPieceData();
  const activity = await getActivity({ limit: 500, names: d.names });
  return (
    <div>
      <Header title="Activity" subtitle="Every move, tally, bill and change recorded in the data repository, newest first" />
      {activity.available ? (
        <ActivityList entries={activity.entries} showAuthor={activity.multipleAuthors} kinds={d.kinds} photos={d.photos} />
      ) : (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          History is not available. The data folder is not a git repository.
        </p>
      )}
    </div>
  );
}
