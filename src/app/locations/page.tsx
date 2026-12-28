import Header from '@/components/layout/Header';
import PiecesView from '@/components/pieces/PiecesView';
import { getActivity } from '@/lib/activity';
import { loadPieceData, recentMovesByLocation } from '@/lib/pieces';

export const dynamic = 'force-dynamic';

export default async function LocationsPage() {
  const d = await loadPieceData();
  const activity = await getActivity({ limit: 300, names: d.names });
  const moves = activity.entries.flatMap((e) => e.moves);
  return (
    <div>
      <Header title="Locations" subtitle="Where each piece is kept, when it was last counted, and what moved in or out" />
      <PiecesView
        initialPieces={d.pieces}
        locations={d.locations}
        seen={d.tallyIndex.lastSeen}
        missingIds={d.attention.missingLastTally}
        attention={d.attentionMap}
        recentMoves={recentMovesByLocation(moves)}
        defaultView="location"
      />
    </div>
  );
}
