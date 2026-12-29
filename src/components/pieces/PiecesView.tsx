'use client';
import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArticleWithValue, LocationKind } from '@/types';
import { applyFilters, hasFilters } from '@/lib/filter';
import { NO_LOCATION, goldGrams } from '@/lib/register';
import { inferKind, locationSlug } from '@/lib/locations';
import LocalTime from '@/components/ui/LocalTime';
import ArticleEditorModal from '@/components/articles/ArticleEditorModal';
import MoveRow, { MoveItem } from '@/components/register/MoveRow';
import ConfirmDeleteDialog from '@/components/ui/ConfirmDeleteDialog';
import { LocationIcon, VaultIcon } from '@/components/ui/Icons';
import PieceCard from './PieceCard';
import { PER_ROW_OPTIONS, PerRow, cardSizes, gridClass, usePerRow } from './usePerRow';
import FilterBar, { useFilters } from './FilterBar';

export interface LocationSummary {
  name: string;
  kind: LocationKind;
  lastTally: string | null; // ISO date
}

interface PiecesViewProps {
  initialPieces: ArticleWithValue[];
  locations: LocationSummary[];
  seen: Record<string, string>;                 // article id -> ISO date of the last tally that saw it
  missingIds: string[];                         // missing in their location's last tally
  attention: Record<string, string[]>;          // attention filter value -> article ids
  recentMoves: Record<string, MoveItem[]>;      // location -> recent moves in and out
  defaultView: 'grid' | 'location';
}

const METALS = ['GOLD', 'SILVER', 'PLATINUM', 'DIAMOND'];

function Toggle({ view, onChange }: { view: string; onChange: (v: 'grid' | 'location') => void }) {
  const opts: ['grid' | 'location', string][] = [['grid', 'Grid'], ['location', 'By location']];
  return (
    <div className="inline-flex rounded-lg border p-0.5" style={{ borderColor: 'var(--line)', background: 'var(--panel)' }} role="group" aria-label="View">
      {opts.map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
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
  );
}

export default function PiecesView({
  initialPieces, locations, seen, missingIds, attention, recentMoves, defaultView,
}: PiecesViewProps) {
  const [pieces, setPieces] = useState<ArticleWithValue[]>(initialPieces);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<ArticleWithValue | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [filters, setFilters] = useFilters();
  const [perRow, setPerRow] = usePerRow();
  const view = filters.view === 'grid' || filters.view === 'location' ? filters.view : defaultView;

  const kinds = useMemo(() => {
    const m: Record<string, LocationKind> = {};
    for (const l of locations) m[l.name] = l.kind;
    for (const p of pieces) if (p.location && !m[p.location]) m[p.location] = inferKind(p.location);
    return m;
  }, [locations, pieces]);
  const missing = useMemo(() => new Set(missingIds), [missingIds]);
  const photos = useMemo(() => Object.fromEntries(pieces.filter((p) => p.photo).map((p) => [p.id, p.photo!])), [pieces]);

  const types = useMemo(() => Array.from(new Set(pieces.flatMap((p) => p.type))).sort(), [pieces]);
  const locationNames = useMemo(
    () => Array.from(new Set([...locations.map((l) => l.name), ...pieces.map((p) => p.location).filter((l): l is string => !!l)])).sort(),
    [locations, pieces],
  );

  const filtered = useMemo(() => applyFilters(pieces, filters, attention), [pieces, filters, attention]);
  const filtering = hasFilters(filters);

  // Sections for "By location". Without filters, empty places still show.
  const sections = useMemo(() => {
    const map = new Map<string, ArticleWithValue[]>();
    if (!filtering) for (const l of locations) map.set(l.name, []);
    for (const p of filtered) {
      const key = p.location || NO_LOCATION;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return [...map.entries()]
      .map(([name, list]) => ({
        name, list,
        gold: Math.round(list.reduce((s, a) => s + goldGrams(a), 0) * 10) / 10,
        lastTally: locations.find((l) => l.name === name)?.lastTally ?? null,
      }))
      .sort((a, b) => (a.name === NO_LOCATION ? 1 : b.name === NO_LOCATION ? -1 : 0) || b.list.length - a.list.length || a.name.localeCompare(b.name));
  }, [filtered, filtering, locations]);

  const setView = (v: 'grid' | 'location') => setFilters({ view: v });

  const openAdd = useCallback(() => { setEditing(null); setEditorOpen(true); }, []);
  const openEdit = useCallback((a: ArticleWithValue) => { setEditing(a); setEditorOpen(true); }, []);
  const closeEditor = useCallback(() => { setEditorOpen(false); setEditing(null); }, []);
  const handleSave = useCallback((saved: ArticleWithValue) => {
    setPieces((prev) => {
      const i = prev.findIndex((a) => a.id === saved.id);
      if (i >= 0) { const next = [...prev]; next[i] = saved; return next; }
      return [saved, ...prev];
    });
    closeEditor();
  }, [closeEditor]);

  const confirmDelete = useCallback(async () => {
    if (!deleteId) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/articles/${deleteId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(String(res.status));
      setPieces((prev) => prev.filter((a) => a.id !== deleteId));
      setDeleteId(null);
    } catch {
      setDeleteError('Could not delete. Nothing was removed. Try again.');
    } finally {
      setDeleting(false);
    }
  }, [deleteId]);
  const deleteTarget = deleteId ? pieces.find((a) => a.id === deleteId) : null;

  const card = (a: ArticleWithValue) => (
    <PieceCard
      key={a.id}
      article={a}
      sizes={cardSizes(perRow)}
      kind={a.location ? kinds[a.location] : undefined}
      seen={a.location ? seen[a.id] ?? null : undefined}
      missing={missing.has(a.id)}
      onEdit={() => openEdit(a)}
      onDelete={() => { setDeleteError(null); setDeleteId(a.id); }}
    />
  );

  return (
    <div className="space-y-5" data-wide>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Toggle view={view} onChange={setView} />
        <label className="ml-auto hidden items-center gap-2 text-sm lg:flex" style={{ color: 'var(--muted)' }}>
          Per row
          <select
            value={perRow}
            onChange={(e) => setPerRow(Number(e.target.value) as PerRow)}
            className="rounded-lg border px-2 py-1.5 text-sm outline-none"
            style={{ background: 'var(--panel)', borderColor: 'var(--line)', color: 'var(--text)' }}
          >
            {PER_ROW_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button
          type="button"
          onClick={openAdd}
          className="whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
          style={{ background: 'var(--cyan)', color: 'var(--base)' }}
        >
          + Add Article
        </button>
      </div>

      <FilterBar
        types={types}
        metals={METALS}
        locations={locationNames}
        shown={filtered.length}
        total={pieces.length}
      />

      {pieces.length === 0 ? (
        <div className="rounded-xl border p-10 text-center" style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}>
          <p style={{ color: 'var(--muted)' }}>No pieces yet. Use &quot;Add Article&quot; to register your first one.</p>
        </div>
      ) : filtered.length === 0 && (filtering || view === 'grid') ? (
        <div className="rounded-xl border p-10 text-center" style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}>
          <p style={{ color: 'var(--muted)' }}>Nothing matches these filters.</p>
        </div>
      ) : view === 'grid' ? (
        <div className={gridClass(perRow)}>
          {filtered.map(card)}
        </div>
      ) : (
        <div className="space-y-12">
          {sections.map((s) => {
            const real = s.name !== NO_LOCATION;
            const kind = kinds[s.name] ?? 'place';
            const moves = recentMoves[s.name] ?? [];
            return (
              <section key={s.name} aria-labelledby={`loc-${locationSlug(s.name)}`}>
                <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <span style={{ color: 'var(--cyan)' }}><LocationIcon kind={real ? kind : 'place'} size={22} /></span>
                  <h2 id={`loc-${locationSlug(s.name)}`}>{s.name}</h2>
                  <span className="chip">{s.list.length} {s.list.length === 1 ? 'piece' : 'pieces'}</span>
                  <span className="font-mono text-[12px]" style={{ color: 'var(--amber)' }}>{s.gold} g gold</span>
                  {real && (
                    <span className="font-mono text-[12px]" style={{ color: 'var(--muted)' }}>
                      {s.lastTally ? <>last tally <LocalTime iso={s.lastTally} short /></> : 'never tallied'}
                    </span>
                  )}
                  {real && s.list.length > 0 && (
                    <Link
                      href={`/tally/${locationSlug(s.name)}`}
                      className="ml-auto inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors hover:border-(--cyan)"
                      style={{ borderColor: 'var(--line-strong)', color: 'var(--cyan)' }}
                    >
                      <VaultIcon size={16} /> Start tally
                    </Link>
                  )}
                </div>
                {s.list.length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--muted)' }}>Nothing is kept here right now.</p>
                ) : (
                  <div className={gridClass(perRow)}>
                    {s.list.map(card)}
                  </div>
                )}
                {moves.length > 0 && !filtering && (
                  <div className="mt-5">
                    <div className="eyebrow mb-2">Recent moves in and out</div>
                    <div className="space-y-2">
                      {moves.map((m, i) => (
                        <MoveRow key={`${m.id}-${i}`} move={m} kinds={kinds} photo={photos[m.id]} />
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {editorOpen && (
        <ArticleEditorModal article={editing} onSave={handleSave} onClose={closeEditor} />
      )}

      <ConfirmDeleteDialog
        open={!!deleteId}
        itemName={deleteTarget?.name ?? deleteId ?? ''}
        onCancel={() => { setDeleteId(null); setDeleteError(null); }}
        onConfirm={confirmDelete}
        busy={deleting}
        error={deleteError}
      />
    </div>
  );
}
