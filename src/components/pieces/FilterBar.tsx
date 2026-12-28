'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState } from 'react';
import { FILTER_KEYS, FilterState, readFilters, hasFilters, ATTENTION_LABEL } from '@/lib/filter';
import { SearchIcon } from '@/components/ui/Icons';

const fieldStyle: React.CSSProperties = {
  background: 'var(--panel)',
  border: '1px solid var(--line)',
  color: 'var(--text)',
};

// Reads and writes the filters in the URL query. Shared by every piece list.
export function useFilters(): [FilterState, (patch: Partial<FilterState>) => void, () => void] {
  const params = useSearchParams();
  const filters = readFilters((k) => params.get(k));
  const set = useCallback((patch: Partial<FilterState>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v); else next.delete(k);
    }
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, []);
  const clear = useCallback(() => {
    const next = new URLSearchParams(window.location.search);
    for (const k of FILTER_KEYS) if (k !== 'sort' && k !== 'view') next.delete(k);
    const qs = next.toString();
    window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
  }, []);
  return [filters, set, clear];
}

interface FilterBarProps {
  types: string[];
  metals: string[];
  locations: string[];
  // With basePath, changes navigate to that page (used on the Register) instead of filtering in place.
  basePath?: string;
  compact?: boolean;
  shown?: number;
  total?: number;
}

const METAL_LABEL: Record<string, string> = { GOLD: 'Gold', SILVER: 'Silver', PLATINUM: 'Platinum', DIAMOND: 'Diamond' };

export default function FilterBar({ types, metals, locations, basePath, compact, shown, total }: FilterBarProps) {
  const router = useRouter();
  const [filters, setInPlace, clearInPlace] = useFilters();
  const [resetKey, setResetKey] = useState(0);

  const set = (patch: Partial<FilterState>) => {
    if (!basePath) return setInPlace(patch);
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...patch })) if (v) next.set(k, v);
    router.push(`${basePath}?${next.toString()}`);
  };

  const active = hasFilters(filters);
  const sel = (key: keyof FilterState, label: string, options: [string, string][]) => (
    <select
      aria-label={label}
      value={filters[key]}
      onChange={(e) => set({ [key]: e.target.value })}
      className="min-w-0 rounded-lg px-3 py-2 text-sm outline-none"
      style={{ ...fieldStyle, color: filters[key] ? 'var(--text)' : 'var(--muted)' }}
    >
      <option value="">{label}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <div className="space-y-2">
      <form
        className="flex flex-wrap items-center gap-2"
        role="search"
        onSubmit={(e) => e.preventDefault()}
      >
        <div className="relative min-w-[200px] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }}>
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            aria-label="Search pieces"
            defaultValue={filters.q}
            key={resetKey}
            onChange={(e) => { if (!basePath) set({ q: e.target.value }); }}
            onKeyDown={(e) => { if (basePath && e.key === 'Enter') set({ q: (e.target as HTMLInputElement).value }); }}
            placeholder="Search name, notes, type, place"
            className="w-full rounded-lg py-2 pl-9 pr-3 text-sm outline-none"
            style={fieldStyle}
          />
        </div>
        {sel('type', 'Type', types.map((t) => [t, t]))}
        {!compact && sel('metal', 'Metal', metals.map((m) => [m, METAL_LABEL[m] ?? m]))}
        {sel('location', 'Place', [...locations.map((l) => [l, l] as [string, string]), ['__none', 'No location']])}
        {!compact && sel('bill', 'Bill', [
          ['with', 'With bill'], ['none', 'No bill'], ['untagged', 'Not tagged'], ['missing', 'No bill or not tagged'],
        ])}
        {!compact && (
          <select
            aria-label="Sort"
            value={filters.sort || 'name'}
            onChange={(e) => set({ sort: e.target.value === 'name' ? '' : e.target.value })}
            className="rounded-lg px-3 py-2 text-sm outline-none"
            style={fieldStyle}
          >
            <option value="name">Sort: name</option>
            <option value="date">Sort: purchase date</option>
            <option value="weight">Sort: weight</option>
          </select>
        )}
      </form>
      {(active || shown !== undefined) && !basePath && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]" style={{ color: 'var(--muted)' }}>
          {shown !== undefined && total !== undefined && (
            <span className="font-mono text-[12px]">{shown} of {total} pieces</span>
          )}
          {filters.attention && (
            <span className="chip" style={{ color: 'var(--amber)', borderColor: 'var(--amber)' }}>
              {ATTENTION_LABEL[filters.attention] ?? filters.attention}
            </span>
          )}
          {active && (
            <button
              type="button"
              onClick={() => { clearInPlace(); setResetKey((k) => k + 1); }}
              className="hover-link underline underline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
