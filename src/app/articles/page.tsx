import Header from '@/components/layout/Header';
import PiecesView from '@/components/pieces/PiecesView';
import { loadPieceData } from '@/lib/pieces';

// Data is read from the filesystem (the data repo), which Next's cache can't
// track. Render on every request so edits show up without a server restart.
export const dynamic = 'force-dynamic';

export default async function ArticlesPage() {
  const d = await loadPieceData();
  return (
    <div>
      <Header
        title="Articles"
        subtitle={`${d.pieces.length} piece${d.pieces.length !== 1 ? 's' : ''} in your collection`}
      />
      <PiecesView
        initialPieces={d.pieces}
        locations={d.locations}
        seen={d.tallyIndex.lastSeen}
        missingIds={d.attention.missingLastTally}
        attention={d.attentionMap}
        recentMoves={{}}
        defaultView="grid"
      />
    </div>
  );
}
