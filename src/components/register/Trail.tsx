import { LocationKind } from '@/types';
import { TrailStop } from '@/lib/flows';
import LocationChip from '@/components/ui/LocationChip';
import { ArrowIcon } from '@/components/ui/Icons';

// The journey of one piece, oldest to now, with the time spent at each place.
export default function Trail({ stops, kinds }: { stops: TrailStop[]; kinds: Record<string, LocationKind> }) {
  if (stops.length === 0) {
    return <p className="text-sm" style={{ color: 'var(--muted)' }}>No location recorded for this piece yet.</p>;
  }
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
      {stops.map((s, i) => (
        <li key={`${s.location}-${i}`} className="flex items-center gap-2">
          {i > 0 && <span style={{ color: 'var(--muted)' }}><ArrowIcon size={16} /></span>}
          <span className="flex flex-col items-start gap-1">
            <LocationChip name={s.location} kind={kinds[s.location]} muted={!s.current} />
            <span className="font-mono text-[11px]" style={{ color: s.current ? 'var(--cyan)' : 'var(--muted)' }}>
              {s.current ? 'now' : s.duration}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
