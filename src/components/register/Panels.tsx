import Link from 'next/link';
import { Article, LocationKind } from '@/types';
import { RegisterStats, Moments, totalGrams } from '@/lib/stats';
import { KIND_COLOR, KIND_LABEL } from '@/lib/locations';
import { Attention } from '@/lib/tally-calc';
import { Flow } from '@/lib/flows';
import { formatDay } from '@/lib/format';
import LocationChip from '@/components/ui/LocationChip';
import { ArrowIcon, LocationIcon } from '@/components/ui/Icons';
import Thumb from './Thumb';

const panel = { background: 'var(--panel)', borderColor: 'var(--line)' } as const;
const KARAT_COLOR: Record<number, string> = { 24: '#ffe3b8', 22: '#ffcc87', 18: '#e8a95f', 14: '#c88a45' };
const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 1 });

function Panel({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border p-5 sm:p-6 ${className}`} style={panel}>
      <h2 className="eyebrow mb-4">{title}</h2>
      {children}
    </section>
  );
}

function StackBar({ slices, label }: { slices: { key: string; pct: number; color: string; title: string }[]; label: string }) {
  return (
    <div className="flex h-3 w-full overflow-hidden rounded-full" style={{ background: 'var(--base)' }} role="img" aria-label={label}>
      {slices.map((s) => (
        <span key={s.key} title={s.title} style={{ width: `${s.pct}%`, background: s.color, marginRight: 1 }} />
      ))}
    </div>
  );
}

export function PureGoldPanel({ stats }: { stats: RegisterStats }) {
  const total = stats.karats.reduce((s, k) => s + k.grams, 0);
  return (
    <Panel title="Pure gold (24K equivalent)">
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-5xl font-semibold tracking-tight" style={{ color: 'var(--amber)' }}>
          {fmt(stats.pureGold)}
        </span>
        <span className="font-mono text-lg" style={{ color: 'var(--muted)' }}>g</span>
      </div>
      <p className="mt-1 text-[13px]" style={{ color: 'var(--muted)' }}>
        Across {stats.pieces} {stats.pieces === 1 ? 'piece' : 'pieces'}, counted by purity
      </p>
      {stats.karats.length > 0 ? (
        <div className="mt-5 space-y-3">
          <StackBar
            label="Gold weight by karat"
            slices={stats.karats.map((k) => ({
              key: String(k.karat), pct: total ? (k.grams / total) * 100 : 0,
              color: KARAT_COLOR[k.karat] ?? '#a8743c', title: `${k.karat}K ${k.grams} g`,
            }))}
          />
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[12px]">
            {stats.karats.map((k) => (
              <li key={k.karat} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: KARAT_COLOR[k.karat] ?? '#a8743c' }} aria-hidden="true" />
                {k.karat}K <span style={{ color: 'var(--muted)' }}>{fmt(k.grams)} g</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-5 text-sm" style={{ color: 'var(--muted)' }}>No gold registered yet.</p>
      )}
      {(stats.diamondCarats > 0 || stats.silverGrams > 0 || stats.platinumGrams > 0) && (
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[12px]" style={{ color: 'var(--muted)' }}>
          {stats.diamondCarats > 0 && <span><span style={{ color: '#83e5f5' }}>{fmt(stats.diamondCarats)} ct</span> diamond</span>}
          {stats.silverGrams > 0 && <span><span style={{ color: '#c7d0de' }}>{fmt(stats.silverGrams)} g</span> silver</span>}
          {stats.platinumGrams > 0 && <span><span style={{ color: '#bbabfc' }}>{fmt(stats.platinumGrams)} g</span> platinum</span>}
        </p>
      )}
    </Panel>
  );
}

// Bill coverage: pieces with a bill on file. "Missing" = marked no bill, or not tagged yet.
export function BillRing({ stats }: { stats: RegisterStats }) {
  const r = 46, c = 2 * Math.PI * r;
  const frac = stats.pieces ? stats.withBill / stats.pieces : 0;
  return (
    <Panel title="Bill coverage">
      {stats.pieces === 0 ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>Add a piece to start tracking bills.</p>
      ) : (
        <Link href="/articles?bill=missing" className="group flex items-center gap-5">
          <svg width="112" height="112" viewBox="0 0 112 112" role="img" aria-label={`${stats.withBill} of ${stats.pieces} pieces have a bill`}>
            <circle cx="56" cy="56" r={r} fill="none" stroke="var(--line)" strokeWidth="10" />
            <circle
              cx="56" cy="56" r={r} fill="none" stroke="var(--green)" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={`${c * frac} ${c}`} transform="rotate(-90 56 56)"
            />
            <text x="56" y="62" textAnchor="middle" fontSize="20" fontWeight="600" fill="var(--text)" fontFamily="var(--mono)">
              {Math.round(frac * 100)}%
            </text>
          </svg>
          <div>
            <p className="text-lg font-semibold tracking-tight">{stats.withBill} of {stats.pieces} have a bill</p>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--muted)' }}>
              {stats.missingBill === 0
                ? 'Every piece is covered.'
                : `${stats.missingBill} marked no bill or not tagged yet`}
            </p>
            {stats.missingBill > 0 && (
              <p className="mt-2 text-[13px] group-hover:underline" style={{ color: 'var(--cyan)' }}>See which pieces</p>
            )}
          </div>
        </Link>
      )}
    </Panel>
  );
}

export function GoldWherePanel({ stats }: { stats: RegisterStats }) {
  const total = stats.goldByLocation.reduce((s, l) => s + l.pure, 0);
  return (
    <Panel title="Where the gold sits">
      {total === 0 ? (
        <p className="text-sm" style={{ color: 'var(--muted)' }}>No gold to place yet.</p>
      ) : (
        <div className="space-y-4">
          <StackBar
            label="Pure gold by place"
            slices={stats.goldByLocation.map((l) => ({
              key: l.name, pct: (l.pure / total) * 100, color: KIND_COLOR[l.kind],
              title: `${l.name}: ${fmt(l.pure)} g`,
            }))}
          />
          <ul className="space-y-1.5">
            {stats.goldByKind.map((k) => (
              <li key={k.kind} className="flex items-center gap-2 text-sm">
                <span style={{ color: KIND_COLOR[k.kind] }}><LocationIcon kind={k.kind} size={16} /></span>
                <span>{KIND_LABEL[k.kind]}s</span>
                <span className="ml-auto font-mono text-[12px]">{Math.round(k.pct)}%</span>
                <span className="w-16 text-right font-mono text-[12px]" style={{ color: 'var(--muted)' }}>{fmt(k.pure)} g</span>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]" style={{ color: 'var(--muted)' }}>
            {stats.goldByLocation.map((l) => (
              <li key={l.name} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: KIND_COLOR[l.kind] }} aria-hidden="true" />
                {l.name} <span className="font-mono">{Math.round((l.pure / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

function Moment({ label, article, note }: { label: string; article: Article; note: string }) {
  return (
    <Link
      href={`/articles/${article.id}`}
      className="flex items-center gap-3 rounded-xl border p-3 transition-colors hover:border-(--line-strong)"
      style={panel}
    >
      <Thumb photo={article.photo} name={article.name} size={52} />
      <div className="min-w-0">
        <div className="eyebrow">{label}</div>
        <div className="truncate text-sm font-medium">{article.name}</div>
        <div className="truncate font-mono text-[11px]" style={{ color: 'var(--muted)' }}>{note}</div>
      </div>
    </Link>
  );
}

export function MomentsRow({ moments }: { moments: Moments }) {
  const yrs = (n: number) => `${n} year${n === 1 ? '' : 's'}`;
  const cards: React.ReactNode[] = [];
  if (moments.onThisDay.length > 0) {
    for (const o of moments.onThisDay.slice(0, 2)) {
      cards.push(<Moment key={`d-${o.article.id}`} label="On this day" article={o.article} note={`${yrs(o.years)} ago today`} />);
    }
  } else if (moments.upcoming) {
    const u = moments.upcoming;
    cards.push(
      <Moment
        key="up" label="Coming up" article={u.article}
        note={`${yrs(u.years)} on ${u.days === 1 ? 'tomorrow' : `in ${u.days} days`}`}
      />,
    );
  }
  if (moments.newest) cards.push(<Moment key="n" label="Newest" article={moments.newest} note={formatDay(moments.newest.purchase_date)} />);
  if (moments.heaviest) cards.push(<Moment key="h" label="Heaviest" article={moments.heaviest} note={`${fmt(totalGrams(moments.heaviest))} g of metal`} />);
  if (moments.oldest) cards.push(<Moment key="o" label="Oldest" article={moments.oldest} note={formatDay(moments.oldest.purchase_date)} />);
  if (cards.length === 0) {
    return <p className="text-sm" style={{ color: 'var(--muted)' }}>Moments will appear once pieces have purchase dates.</p>;
  }
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">{cards}</div>;
}

export function AttentionPanel({ attention }: { attention: Attention }) {
  const rows: { key: string; label: string; count: number; href: string; danger?: boolean }[] = [
    { key: 'miss', label: 'Missing in last tally', count: attention.missingLastTally.length, href: '/articles?attention=missing-last-tally', danger: true },
    { key: 'tally', label: 'Not tallied (never, or over 180 days ago)', count: attention.notTallied.length, href: '/articles?attention=not-tallied' },
    { key: 'bill', label: 'No bill tag', count: attention.noBillTag.length, href: '/articles?attention=no-bill-tag' },
    { key: 'photo', label: 'No photo', count: attention.noPhoto.length, href: '/articles?attention=no-photo' },
    { key: 'loc', label: 'No location', count: attention.noLocation.length, href: '/articles?attention=no-location' },
  ].filter((r) => r.count > 0);
  return (
    <Panel title="Needs attention">
      {rows.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--green)' }}>All clear. Every piece is tagged, photographed, placed and recently counted.</p>
      ) : (
        <ul className="divide-y" style={{ borderColor: 'var(--line)' }}>
          {rows.map((r) => (
            <li key={r.key} style={{ borderColor: 'var(--line)' }}>
              <Link href={r.href} className="flex items-center gap-3 py-2.5 hover:opacity-90">
                <span
                  className="w-9 text-right font-mono text-lg font-semibold"
                  style={{ color: r.danger ? 'var(--danger)' : 'var(--text)' }}
                >
                  {r.count}
                </span>
                <span className="text-sm" style={{ color: r.danger ? 'var(--danger)' : 'var(--text)' }}>{r.label}</span>
                <span className="ml-auto" style={{ color: 'var(--muted)' }}><ArrowIcon size={14} /></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function FlowsRows({ flows, kinds }: { flows: Flow[]; kinds: Record<string, LocationKind> }) {
  const max = Math.max(...flows.map((f) => f.count));
  return (
    <ul className="space-y-3">
      {flows.map((f) => {
        const h = 2 + Math.round((f.count / max) * 8);
        return (
          <li key={`${f.from}>${f.to}`} className="flex flex-wrap items-center gap-x-3 gap-y-2" aria-label={`${f.count} from ${f.from} to ${f.to}`}>
            <LocationChip name={f.from} kind={kinds[f.from]} muted />
            <span className="flex items-center" style={{ color: 'var(--cyan)' }} aria-hidden="true">
              <span className="block w-10 rounded-full" style={{ height: h, background: 'currentColor' }} />
              <ArrowIcon size={14} />
            </span>
            <LocationChip name={f.to} kind={kinds[f.to]} />
            <span className="ml-auto font-mono text-[12px]" style={{ color: 'var(--muted)' }}>
              {f.count} {f.count === 1 ? 'piece' : 'pieces'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export { Panel };
