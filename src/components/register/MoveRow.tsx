import Link from 'next/link';
import { LocationKind } from '@/types';
import LocationChip from '@/components/ui/LocationChip';
import { ArrowIcon } from '@/components/ui/Icons';
import Thumb from './Thumb';
import { formatDay } from '@/lib/format';

export interface MoveItem {
  id: string;
  name: string;
  from?: string;
  to?: string;
  date: string;
}

// One move as a first-class row: piece, [from] -> [to], date. "new" on the left for a first placement.
export default function MoveRow({
  move, kinds, photo, hidePiece, showDate = true,
}: {
  move: MoveItem;
  kinds: Record<string, LocationKind>;
  photo?: string;
  hidePiece?: boolean;
  showDate?: boolean;
}) {
  const placed = !move.from;
  const label = placed
    ? `${move.name} placed in ${move.to ?? 'nowhere'}`
    : `${move.name} moved from ${move.from} to ${move.to ?? 'no location'}`;
  const piece = (
    <>
      <Thumb photo={photo} name={move.name} size={36} />
      <span className="min-w-0 truncate text-sm font-medium">{move.name}</span>
    </>
  );
  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2.5"
      style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
      role="group"
      aria-label={label}
    >
      {!hidePiece && (
        <Link href={`/articles/${move.id}`} className="hover-link flex min-w-0 max-w-full items-center gap-3 sm:w-56">
          {piece}
        </Link>
      )}
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {placed ? (
          <span className="chip" style={{ color: 'var(--green)', borderColor: 'var(--green)' }}>new</span>
        ) : (
          <LocationChip name={move.from!} kind={kinds[move.from!]} muted />
        )}
        <span style={{ color: 'var(--muted)' }}><ArrowIcon size={16} /></span>
        {move.to ? (
          <LocationChip name={move.to} kind={kinds[move.to]} />
        ) : (
          <span className="chip">no location</span>
        )}
      </div>
      {showDate && (
        <span className="ml-auto font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
          {formatDay(move.date)}
        </span>
      )}
    </div>
  );
}
