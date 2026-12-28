import { ActivityEntry } from '@/lib/activity';
import { LocationKind } from '@/types';
import MoveRow from './MoveRow';
import TallyRow from './TallyRow';
import ActionRow from './ActionRow';

const KIND_ACTION = { article: 'update', photo: 'photo', invoice: 'bill' } as const;

interface Row { key: string; node: React.ReactNode }

function rowsFor(
  e: ActivityEntry, kinds: Record<string, LocationKind>, photos: Record<string, string>,
  hidePieces: boolean | undefined, showAuthor: boolean,
): Row[] {
  const rows: Row[] = [];
  e.moves.forEach((m, i) => rows.push({
    key: `mv-${m.id}-${i}`,
    node: <MoveRow move={m} kinds={kinds} photo={photos[m.id]} hidePiece={hidePieces} />,
  }));
  e.tallies.forEach((t, i) => rows.push({ key: `ty-${i}`, node: <TallyRow tally={t} date={e.date} /> }));
  e.actions.forEach((a, i) => rows.push({
    key: `ac-${i}`,
    node: <ActionRow {...a} date={e.date} hidePiece={hidePieces} />,
  }));
  if (!e.structured) {
    // Older commits without trailers: show what the file list says.
    const movedIds = new Set(e.moves.map((m) => m.id));
    e.changes
      .filter((c) => !(c.kind === 'article' && movedIds.has(c.id)))
      .forEach((c, i) => rows.push({
        key: `ch-${c.kind}-${c.id}-${i}`,
        node: <ActionRow
          action={c.status === 'added' && c.kind === 'article' ? 'add' : c.status === 'removed' && c.kind === 'article' ? 'delete' : KIND_ACTION[c.kind]}
          id={c.id} name={c.name} date={e.date} hidePiece={hidePieces}
        />,
      }));
    e.notes.forEach((n, i) => rows.push({
      key: `nt-${i}`,
      node: <ActionRow action={n.startsWith('Prices') ? 'prices' : n.startsWith('Locations') ? 'locations' : 'edit'} detail={n} date={e.date} />,
    }));
  }
  if (rows.length === 0) {
    rows.push({ key: 'msg', node: <ActionRow action="edit" detail={e.message} date={e.date} /> });
  }
  if (showAuthor) {
    rows.push({
      key: 'by',
      node: <p className="px-1 font-mono text-[11px]" style={{ color: 'var(--muted)' }}>by {e.author}</p>,
    });
  }
  return rows;
}

export default function ActivityList({
  entries, showAuthor, hidePieces, kinds = {}, photos = {},
}: {
  entries: ActivityEntry[];
  showAuthor: boolean;
  hidePieces?: boolean; // used on a single article page, where the piece is obvious
  kinds?: Record<string, LocationKind>;
  photos?: Record<string, string>;
}) {
  if (entries.length === 0) {
    return (
      <p className="text-sm" style={{ color: 'var(--muted)' }}>
        No history yet. Moves, bills, photos and tallies will show up here as you save them.
      </p>
    );
  }
  return (
    <ol className="space-y-2">
      {entries.map((e) => (
        <li key={e.hash} className="space-y-1.5">
          {rowsFor(e, kinds, photos, hidePieces, showAuthor).map((r) => (
            <div key={r.key}>{r.node}</div>
          ))}
        </li>
      ))}
    </ol>
  );
}
