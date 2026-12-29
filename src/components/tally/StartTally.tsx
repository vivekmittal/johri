import Link from 'next/link';
import { Article, LocationKind } from '@/types';
import { locationSlug } from '@/lib/locations';
import LocationChip from '@/components/ui/LocationChip';
import LocalTime from '@/components/ui/LocalTime';
import { VaultIcon } from '@/components/ui/Icons';

interface Place { name: string; kind: LocationKind; lastTally: string | null }

// Starting a tally is the main job: every place that holds pieces, the longest uncounted first.
export default function StartTally({ locations, pieces }: { locations: Place[]; pieces: Article[] }) {
  const places = locations
    .map((l) => ({ ...l, count: pieces.filter((p) => p.location === l.name).length }))
    .filter((l) => l.count > 0)
    .sort((a, b) => (a.lastTally ?? '').localeCompare(b.lastTally ?? '') || a.name.localeCompare(b.name));

  return (
    <section aria-labelledby="start-tally">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="start-tally">Start a tally</h2>
        <Link href="/locations" className="hover-link text-sm" style={{ color: 'var(--muted)' }}>All pieces by location</Link>
      </div>
      {places.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>No piece has a location yet, so there is nothing to tally.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3">
          {places.map((l) => (
            <li
              key={l.name}
              className="flex items-center justify-between gap-3 rounded-xl border p-3"
              style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <LocationChip name={l.name} kind={l.kind} />
                  <span className="font-mono text-[12px]">{l.count} {l.count === 1 ? 'piece' : 'pieces'}</span>
                </div>
                <p className="font-mono text-[11px]" style={{ color: l.lastTally ? 'var(--muted)' : 'var(--amber)' }}>
                  {l.lastTally ? <>last tally <LocalTime iso={l.lastTally} /></> : 'never tallied'}
                </p>
              </div>
              <Link
                href={`/tally/${locationSlug(l.name)}`}
                aria-label={`Start tally at ${l.name}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-opacity hover:opacity-90"
                style={{ background: 'var(--cyan)', color: 'var(--base)' }}
              >
                <VaultIcon size={15} /> Start tally
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
