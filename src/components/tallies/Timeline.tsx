'use client';
import Link from 'next/link';
import { LocationKind } from '@/types';
import { Visit } from '@/lib/tally-calc';
import { inferKind } from '@/lib/locations';
import { DayParts, localDayParts } from '@/lib/format';
import Thumb from '@/components/register/Thumb';
import LocationChip from '@/components/ui/LocationChip';
import DayTimeline from '@/components/ui/DayTimeline';
import { useInBrowser } from '@/components/ui/LocalTime';
import Result from './Result';

export interface TimelinePiece { id: string; name: string; photo?: string }

interface Day { parts: DayParts; visits: Visit[] }

// Visits arrive newest first; group them by the viewer's calendar day.
function byDay(visits: Visit[]): Day[] {
  const days: Day[] = [];
  for (const v of visits) {
    const parts = localDayParts(v.date);
    const last = days[days.length - 1];
    if (last && last.parts.key === parts.key) last.visits.push(v);
    else days.push({ parts, visits: [v] });
  }
  return days;
}

function VisitCard({ visit: v, open, pieces, kinds }: {
  visit: Visit; open: boolean; pieces: Map<string, TimelinePiece>; kinds: Record<string, LocationKind>;
}) {
  const all = v.present === v.total;
  return (
    <details open={open} className="rounded-lg border" style={{ background: 'var(--panel)', borderColor: all ? 'var(--line)' : 'var(--danger)' }}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-3">
        <time dateTime={v.date} className="font-mono text-[13px] font-medium">{localDayParts(v.date).time}</time>
        <LocationChip name={v.location} kind={kinds[v.location] ?? inferKind(v.location)} />
        <span className="font-mono text-[12px]" style={{ color: all ? 'var(--green)' : 'var(--danger)' }}>
          {v.present} of {v.total} present
        </span>
        {v.note && <span className="basis-full text-[13px]" style={{ color: 'var(--muted)' }}>{v.note}</span>}
      </summary>
      <ul className="grid grid-cols-1 gap-x-4 border-t border-(--line) px-3 py-2 sm:grid-cols-2 lg:grid-cols-3">
        {v.lines.map((l) => {
          const piece = pieces.get(l.id);
          return (
            <li key={l.id} className="flex items-center gap-3 py-1.5">
              <Thumb photo={piece?.photo} name={piece?.name ?? l.id} size={36} />
              {piece ? (
                <Link href={`/articles/${l.id}`} className="hover-link min-w-0 flex-1 truncate text-sm">{piece.name}</Link>
              ) : (
                <span className="min-w-0 flex-1 truncate font-mono text-[12px]" style={{ color: 'var(--muted)' }} title="Not in the register">
                  {l.id}
                </span>
              )}
              <Result result={l.result} />
            </li>
          );
        })}
      </ul>
    </details>
  );
}

export default function Timeline({ visits, pieces, kinds }: {
  visits: Visit[]; pieces: TimelinePiece[]; kinds: Record<string, LocationKind>;
}) {
  const inBrowser = useInBrowser();
  if (!inBrowser) return <p className="text-sm" style={{ color: 'var(--muted)' }}>Loading dates…</p>;

  const byId = new Map(pieces.map((p) => [p.id, p]));
  const days = byDay(visits).map((d, i) => ({
    parts: d.parts,
    node: d.visits.map((v, j) => (
      <VisitCard key={`${v.date}-${v.location}-${j}`} visit={v} open={i === 0 && j === 0} pieces={byId} kinds={kinds} />
    )),
  }));
  return <DayTimeline days={days} gapLabel="between tallies" />;
}
