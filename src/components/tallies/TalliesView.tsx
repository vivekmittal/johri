'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { LocationKind } from '@/types';
import { PieceTally, Visit } from '@/lib/tally-calc';
import { inferKind } from '@/lib/locations';
import Thumb from '@/components/register/Thumb';
import LocationChip from '@/components/ui/LocationChip';
import { TallyDate } from '@/components/ui/LocalTime';
import { SearchIcon } from '@/components/ui/Icons';
import Result from './Result';
import Timeline from './Timeline';

export interface TallyRowData extends PieceTally {
  id: string;
  name: string;
  photo?: string;
  location?: string;
}

interface Props {
  rows: TallyRowData[];               // current pieces
  visits: Visit[];                    // newest first
  kinds: Record<string, LocationKind>;
}

type View = 'timeline' | 'piece';

const NO_LOCATION_VALUE = '__none';
const fieldStyle: React.CSSProperties = { background: 'var(--panel)', border: '1px solid var(--line)', color: 'var(--text)' };
const panelStyle: React.CSSProperties = { background: 'var(--panel)', borderColor: 'var(--line)' };

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border p-10 text-center" style={panelStyle}>
      <p style={{ color: 'var(--muted)' }}>{children}</p>
    </div>
  );
}

// Table cell. On a phone each row stacks into a card, with the column name beside each value.
function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <td className="px-3 py-2 align-middle max-md:flex max-md:items-center max-md:justify-between max-md:gap-3 max-md:py-1">
      <span className="eyebrow md:hidden">{label}</span>
      <div className="min-w-0 max-md:text-right">{children}</div>
    </td>
  );
}

function ByPiece({ rows, kinds }: { rows: TallyRowData[]; kinds: Props['kinds'] }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [place, setPlace] = useState('');
  const [sort, setSort] = useState('name');

  const places = Array.from(new Set(rows.map((r) => r.location).filter((l): l is string => !!l))).sort();
  const needle = q.trim().toLowerCase();
  const shown = rows.filter((r) =>
    (!needle || r.name.toLowerCase().includes(needle)) &&
    (status === 'all' || (status === 'never' ? !r.last : r.last?.result === status)) &&
    (!place || (place === NO_LOCATION_VALUE ? !r.location : r.location === place)),
  );
  // Never tallied counts as the oldest. Rows arrive sorted by name, which settles ties.
  const when = (r: TallyRowData) => r.last?.date ?? '';
  if (sort === 'newest') shown.sort((a, b) => when(b).localeCompare(when(a)));
  if (sort === 'oldest') shown.sort((a, b) => when(a).localeCompare(when(b)));
  const tallied = rows.filter((r) => r.last).length;
  const chip = (name: string) => <LocationChip name={name} kind={kinds[name] ?? inferKind(name)} />;

  return (
    <div className="space-y-4">
      <p className="text-sm font-medium">{tallied} of {rows.length} pieces tallied</p>
      <div className="flex flex-wrap items-center gap-2" role="search">
        <div className="relative min-w-[200px] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }}>
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-lg py-2 pl-9 pr-3 text-sm outline-none"
            style={fieldStyle}
          />
        </div>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg px-3 py-2 text-sm outline-none" style={fieldStyle}>
          <option value="all">Status: all</option>
          <option value="present">Present</option>
          <option value="missing">Missing</option>
          <option value="never">Never tallied</option>
        </select>
        <select aria-label="Current location" value={place} onChange={(e) => setPlace(e.target.value)} className="min-w-0 rounded-lg px-3 py-2 text-sm outline-none" style={fieldStyle}>
          <option value="">Current location: any</option>
          {places.map((p) => <option key={p} value={p}>{p}</option>)}
          <option value={NO_LOCATION_VALUE}>No location</option>
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-lg px-3 py-2 text-sm outline-none" style={fieldStyle}>
          <option value="name">Sort: name</option>
          <option value="newest">Last tallied: newest</option>
          <option value="oldest">Last tallied: oldest</option>
        </select>
        <span className="font-mono text-[12px]" style={{ color: 'var(--muted)' }}>{shown.length} shown</span>
      </div>

      {shown.length === 0 ? (
        <Empty>{rows.length === 0 ? 'No pieces yet.' : 'Nothing matches these filters.'}</Empty>
      ) : (
        <div className="overflow-x-auto md:rounded-lg md:border" style={panelStyle}>
          <table className="w-full text-sm max-md:block">
            <thead className="max-md:hidden">
              <tr style={{ borderBottom: '1px solid var(--line)' }}>
                {['Piece', 'Current location', 'Last tallied', 'Tallied at', 'Result', 'Visits'].map((h) => (
                  <th key={h} scope="col" className="eyebrow px-3 py-2.5 text-left font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="max-md:block max-md:space-y-3">
              {shown.map((r) => {
                const moved = !!r.last && r.last.location !== r.location;
                return (
                  <tr
                    key={r.id}
                    className="border-(--line) max-md:block max-md:rounded-lg max-md:border max-md:py-2 md:border-b md:last:border-b-0"
                    style={{ background: 'var(--panel)' }}
                  >
                    <td className="px-3 py-2 max-md:block">
                      <Link href={`/articles/${r.id}`} className="hover-link flex items-center gap-3 font-medium">
                        <Thumb photo={r.photo} name={r.name} size={40} />
                        <span className="min-w-0 break-words">{r.name}</span>
                      </Link>
                    </td>
                    <Cell label="Current location">
                      {r.location ? chip(r.location) : <span className="chip">no location</span>}
                    </Cell>
                    <Cell label="Last tallied">
                      {r.last
                        ? <TallyDate iso={r.last.date} />
                        : <span className="chip" style={{ color: 'var(--amber)', borderColor: 'var(--amber)' }}>never tallied</span>}
                    </Cell>
                    <Cell label="Tallied at">
                      {r.last ? (
                        <>
                          {chip(r.last.location)}
                          {moved && (
                            <span className="mt-1 block text-[11px]" style={{ color: 'var(--amber)' }}>
                              differs from current location
                            </span>
                          )}
                        </>
                      ) : <span style={{ color: 'var(--muted)' }}>—</span>}
                    </Cell>
                    <Cell label="Result">
                      {r.last ? <Result result={r.last.result} /> : <span style={{ color: 'var(--muted)' }}>—</span>}
                    </Cell>
                    <Cell label="Visits"><span className="font-mono text-[12px]">{r.visits}</span></Cell>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function TalliesView({ rows, visits, kinds }: Props) {
  // Timeline is the default; "?view=visit" links from elsewhere land on it too.
  const view: View = useSearchParams().get('view') === 'piece' ? 'piece' : 'timeline';
  const setView = (v: View) =>
    window.history.replaceState(null, '', v === 'piece' ? '?view=piece' : window.location.pathname);
  const opts: [View, string][] = [['timeline', 'Timeline'], ['piece', 'By piece']];

  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-lg border p-0.5" style={panelStyle} role="group" aria-label="View">
        {opts.map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            onClick={() => setView(v)}
            className="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            style={{
              background: view === v ? 'var(--raised)' : 'transparent',
              color: view === v ? 'var(--cyan)' : 'var(--muted)',
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {view === 'piece' ? (
        <ByPiece rows={rows} kinds={kinds} />
      ) : visits.length === 0 ? (
        <Empty>No tallies yet. Start one above.</Empty>
      ) : (
        <Timeline visits={visits} pieces={rows} kinds={kinds} />
      )}
    </div>
  );
}
