import Link from 'next/link';
import Header from '@/components/layout/Header';
import ActivityList from '@/components/register/ActivityList';
import MoveRow from '@/components/register/MoveRow';
import { AttentionPanel, BillRing, FlowsRows, GoldWherePanel, MomentsRow, Panel, PureGoldPanel } from '@/components/register/Panels';
import PieceCard from '@/components/pieces/PieceCard';
import FilterBar from '@/components/pieces/FilterBar';
import LocationChip from '@/components/ui/LocationChip';
import { VaultIcon } from '@/components/ui/Icons';
import { getActivity } from '@/lib/activity';
import { formatDay, formatShortDay } from '@/lib/format';
import { computeFlows, dateDaysAgo } from '@/lib/flows';
import { loadPieceData } from '@/lib/pieces';
import { locationSlug } from '@/lib/locations';
import { computeMoments, computeStats } from '@/lib/stats';

// Data is read from the filesystem (the data repo), which Next's cache can't
// track. Render on every request so edits show up without a server restart.
export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const d = await loadPieceData();
  const activity = await getActivity({ limit: 300, names: d.names });
  const stats = computeStats(d.pieces, d.kinds);
  const moments = computeMoments(d.pieces);
  const allMoves = activity.entries.flatMap((e) => e.moves);
  const flows = computeFlows(allMoves, dateDaysAgo(90));
  const placeCount = new Set(d.pieces.map((p) => p.location).filter(Boolean)).size;
  const lastChange = activity.entries[0]?.date;

  // Pieces touched most recently, from the history.
  const byId = new Map(d.pieces.map((p) => [p.id, p]));
  const recentIds: string[] = [];
  for (const e of activity.entries) {
    const ids = [
      ...e.moves.map((m) => m.id),
      ...e.actions.map((a) => a.id ?? ''),
      ...(e.structured ? [] : e.changes.map((c) => c.id)),
    ];
    for (const id of ids) if (byId.has(id) && !recentIds.includes(id)) recentIds.push(id);
    if (recentIds.length >= 4) break;
  }
  const recent = recentIds.slice(0, 4).map((id) => byId.get(id)!);

  const locationTiles = d.locations
    .map((l) => ({ ...l, count: d.pieces.filter((p) => p.location === l.name).length }))
    .filter((l) => l.count > 0);

  const types = Array.from(new Set(d.pieces.flatMap((p) => p.type))).sort();

  return (
    <div className="space-y-10">
      <div>
        <Header
          title="Register"
          subtitle={`${stats.pieces} piece${stats.pieces === 1 ? '' : 's'} in ${placeCount} place${placeCount === 1 ? '' : 's'}${lastChange ? ` · last change ${formatDay(lastChange)}` : ''}`}
        />
        <div className="-mt-4">
          <FilterBar basePath="/articles" compact types={types} metals={[]} locations={d.locationNames} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <PureGoldPanel stats={stats} />
        <GoldWherePanel stats={stats} />
        <BillRing stats={stats} />
      </div>

      <MomentsRow moments={moments} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AttentionPanel attention={d.attention} />
        <Panel title="Flows, last 90 days">
          {flows.length > 0 ? (
            <FlowsRows flows={flows} kinds={d.kinds} />
          ) : allMoves.length > 0 ? (
            <div className="space-y-2">
              <p className="mb-1 text-[13px]" style={{ color: 'var(--muted)' }}>No moves in 90 days. Last moves:</p>
              {allMoves.slice(0, 4).map((m, i) => (
                <MoveRow key={`${m.id}-${i}`} move={m} kinds={d.kinds} photo={d.photos[m.id]} />
              ))}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>No moves recorded yet. Change a piece&apos;s location and it will show here.</p>
          )}
        </Panel>
      </div>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2>Locations</h2>
          <Link href="/locations" className="hover-link text-sm" style={{ color: 'var(--muted)' }}>All pieces by location</Link>
        </div>
        {locationTiles.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--muted)' }}>No piece has a location yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {locationTiles.map((l) => (
              <div key={l.name} className="flex flex-col gap-3 rounded-xl border p-4" style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}>
                <div className="flex items-center justify-between gap-2">
                  <LocationChip name={l.name} kind={l.kind} />
                  <span className="font-mono text-[12px]">{l.count} {l.count === 1 ? 'piece' : 'pieces'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                    {l.lastTally ? `last tally ${formatShortDay(l.lastTally)}` : 'never tallied'}
                  </span>
                  <Link
                    href={`/tally/${locationSlug(l.name)}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium"
                    style={{ color: 'var(--cyan)' }}
                  >
                    <VaultIcon size={15} /> Start tally
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {recent.length > 0 && (
        <section>
          <div className="mb-4 flex items-baseline justify-between">
            <h2>Recently touched</h2>
            <Link href="/articles" className="hover-link text-sm" style={{ color: 'var(--muted)' }}>All pieces</Link>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((a) => (
              <PieceCard
                key={a.id}
                article={a}
                kind={a.location ? d.kinds[a.location] : undefined}
                seen={a.location ? d.tallyIndex.lastSeen[a.id] ?? null : undefined}
                missing={d.attention.missingLastTally.includes(a.id)}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-5 flex items-baseline justify-between">
          <h2>Activity</h2>
          <Link href="/activity" className="hover-link text-sm" style={{ color: 'var(--muted)' }}>Full history</Link>
        </div>
        {activity.available ? (
          <ActivityList
            entries={activity.entries.slice(0, 12)}
            showAuthor={activity.multipleAuthors}
            kinds={d.kinds}
            photos={d.photos}
          />
        ) : (
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            History is not available. The data folder is not a git repository.
          </p>
        )}
      </section>
    </div>
  );
}
