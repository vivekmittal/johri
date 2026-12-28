import Link from 'next/link';
import Header from '@/components/layout/Header';
import Thumb from '@/components/register/Thumb';
import { getArticles, getLocations } from '@/lib/data';
import { getActivity, formatDay } from '@/lib/activity';
import { groupByLocation, metalSummary, NO_LOCATION } from '@/lib/register';

export const dynamic = 'force-dynamic';

export default async function LocationsPage() {
  const [articles, known] = await Promise.all([
    getArticles(),
    getLocations().catch(() => [] as string[]),
  ]);
  const names = Object.fromEntries(articles.map((a) => [a.id, a.name]));
  const activity = await getActivity({ limit: 300, names });
  const groups = groupByLocation(articles, known);

  const moves = activity.entries.flatMap((e) => e.moves.map((m) => ({ ...m, date: e.date })));

  return (
    <div className="space-y-12">
      <Header title="Locations" subtitle="Where each piece is kept, and what moved in or out" />
      {groups.map((g) => {
        const into = moves.filter((m) => (m.to ?? NO_LOCATION) === g.name).slice(0, 5);
        const out = moves.filter((m) => m.from === g.name).slice(0, 5);
        return (
          <section key={g.name}>
            <div className="mb-4 flex flex-wrap items-baseline gap-3">
              <h2>{g.name}</h2>
              <span className="chip">{g.pieces.length} pcs</span>
              <span className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                {g.goldGrams} g gold
              </span>
            </div>
            {g.pieces.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--muted)' }}>Nothing is kept here right now.</p>
            ) : (
              <div
                className="rounded-lg border"
                style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
              >
                {g.pieces.map((a, i) => (
                  <Link
                    key={a.id}
                    href={`/articles/${a.id}`}
                    className="flex items-center gap-4 px-4 py-3"
                    style={{ borderTop: i ? '1px solid var(--line)' : 'none' }}
                  >
                    <Thumb photo={a.photo} name={a.name} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{a.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="text-[13px]" style={{ color: 'var(--muted)' }}>
                          {metalSummary(a) || 'No metal details'}
                        </span>
                        {a.type.map((t) => (
                          <span key={t} className="chip">{t}</span>
                        ))}
                      </div>
                    </div>
                    <span className="hidden font-mono text-[11px] sm:block" style={{ color: 'var(--muted)' }}>
                      {a.purchase_date ? formatDay(String(a.purchase_date)) : ''}
                    </span>
                  </Link>
                ))}
              </div>
            )}
            {(into.length > 0 || out.length > 0) && (
              <div className="mt-3 grid gap-4 text-[13px] sm:grid-cols-2" style={{ color: 'var(--muted)' }}>
                <MoveList title="Recently in" items={into.map((m) => ({ ...m, text: `${m.name}${m.from ? ` from ${m.from}` : ''}` }))} />
                <MoveList title="Recently out" items={out.map((m) => ({ ...m, text: `${m.name}${m.to ? ` to ${m.to}` : ''}` }))} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function MoveList({ title, items }: { title: string; items: { id: string; date: string; text: string }[] }) {
  if (items.length === 0) return <div />;
  return (
    <div>
      <div className="eyebrow mb-1.5">{title}</div>
      <ul className="space-y-1">
        {items.map((m, i) => (
          <li key={`${m.id}-${i}`}>
            <span className="mr-2 font-mono text-[11px]">{formatDay(m.date)}</span>
            <Link href={`/articles/${m.id}`} className="hover-link" style={{ color: 'var(--text)' }}>
              {m.text}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
