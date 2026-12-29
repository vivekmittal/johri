import Header from '@/components/layout/Header';
import StartTally from '@/components/tally/StartTally';
import TalliesView from '@/components/tallies/TalliesView';
import { loadPieceData } from '@/lib/pieces';
import { listVisits, pieceTallies } from '@/lib/tally-calc';

export const dynamic = 'force-dynamic';

export default async function TalliesPage() {
  const d = await loadPieceData();
  const byPiece = pieceTallies(d.pieces.map((p) => p.id), d.tallies);
  const rows = d.pieces
    .map((p) => ({ id: p.id, name: p.name, photo: p.photo, location: p.location, ...byPiece[p.id] }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <Header title="Tallies" subtitle="What has been counted, when and where" />
      <div className="mb-8">
        <StartTally locations={d.locations} pieces={d.pieces} />
      </div>
      <TalliesView rows={rows} visits={listVisits(d.tallies)} kinds={d.kinds} />
    </div>
  );
}
