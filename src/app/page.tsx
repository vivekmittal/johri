import Link from 'next/link';
import Header from '@/components/layout/Header';
import ActivityList from '@/components/register/ActivityList';
import Thumb from '@/components/register/Thumb';
import { getArticles, getLocations } from '@/lib/data';
import { getActivity, formatDay } from '@/lib/activity';
import { computeTotals, groupByLocation, NO_LOCATION } from '@/lib/register';

// Data is read from the filesystem (the data repo), which Next's cache can't
// track. Render on every request so edits show up without a server restart.
export const dynamic = 'force-dynamic';

function Stat({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <div className="mt-1 font-mono text-xl">
        {value}
        {unit && <span className="ml-1 text-xs" style={{ color: 'var(--muted)' }}>{unit}</span>}
      </div>
    </div>
  );
}

export default async function RegisterPage() {
  const [articles, known] = await Promise.all([
    getArticles(),
    getLocations().catch(() => [] as string[]),
  ]);
  const names = Object.fromEntries(articles.map((a) => [a.id, a.name]));
  const activity = await getActivity({ limit: 30, names });
  const totals = computeTotals(articles);
  const groups = groupByLocation(articles, known);
  const placeCount = groups.filter((g) => g.name !== NO_LOCATION && g.pieces.length > 0).length;
  const lastChange = activity.entries[0]?.date;

  return (
    <div className="space-y-12">
      <Header
        title="Register"
        subtitle={`${totals.pieces} piece${totals.pieces === 1 ? '' : 's'} in ${placeCount} place${placeCount === 1 ? '' : 's'}${lastChange ? ` · last change ${formatDay(lastChange)}` : ''}`}
      />

      <section className="-mt-4 flex flex-wrap gap-x-10 gap-y-5">
        <Stat label="Pieces" value={totals.pieces} />
        {totals.goldByKarat.map((g) => (
          <Stat key={g.karat} label={`Gold ${g.karat ? `${g.karat}K` : ''}`.trim()} value={g.grams} unit="g" />
        ))}
        {totals.diamondCarats > 0 && <Stat label="Diamond" value={totals.diamondCarats} unit="ct" />}
        {totals.silverGrams > 0 && <Stat label="Silver" value={totals.silverGrams} unit="g" />}
        {totals.platinumGrams > 0 && <Stat label="Platinum" value={totals.platinumGrams} unit="g" />}
        <Stat label="With bill" value={totals.withBill} />
        <Stat label="No bill" value={totals.noBill} />
        <Stat label="Not tagged" value={totals.notTagged} />
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2>Locations</h2>
          <Link href="/locations" className="hover-link text-sm" style={{ color: 'var(--muted)' }}>
            Details
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => (
            <div
              key={g.name}
              className="rounded-lg border p-5"
              style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[15px] font-semibold tracking-tight">{g.name}</h3>
                <span className="chip">{g.pieces.length} pcs</span>
              </div>
              <div className="mt-1 font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                {g.goldGrams} g gold
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {g.pieces.slice(0, 8).map((a) => (
                  <Link key={a.id} href={`/articles/${a.id}`} title={a.name}>
                    <Thumb photo={a.photo} name={a.name} />
                  </Link>
                ))}
                {g.pieces.length > 8 && (
                  <Link
                    href="/locations"
                    className="flex h-11 items-center px-1 font-mono text-[11px]"
                    style={{ color: 'var(--muted)' }}
                  >
                    +{g.pieces.length - 8}
                  </Link>
                )}
                {g.pieces.length === 0 && (
                  <span className="text-[13px]" style={{ color: 'var(--muted)' }}>Empty</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-baseline justify-between">
          <h2>Activity</h2>
          <Link href="/activity" className="hover-link text-sm" style={{ color: 'var(--muted)' }}>
            Full history
          </Link>
        </div>
        {activity.available ? (
          <ActivityList entries={activity.entries} showAuthor={activity.multipleAuthors} />
        ) : (
          <p className="text-sm" style={{ color: 'var(--muted)' }}>
            History is not available. The data folder is not a git repository.
          </p>
        )}
      </section>
    </div>
  );
}
