// One set of filters for every piece list. State lives in the URL query.
import { Article } from '@/types';
import { totalGrams } from './stats';

export interface FilterState {
  q: string;
  type: string;
  metal: string;
  location: string;
  bill: string;      // '' | with | none | untagged | missing
  attention: string; // '' | no-bill-tag | no-photo | no-location | not-tallied | missing-last-tally
  sort: string;      // name | date | weight
  view: string;      // grid | location (not a filter, but it lives in the URL too)
}

export const FILTER_KEYS = ['q', 'type', 'metal', 'location', 'bill', 'attention', 'sort', 'view'] as const;

export const ATTENTION_LABEL: Record<string, string> = {
  'no-bill-tag': 'No bill tag',
  'no-photo': 'No photo',
  'no-location': 'No location',
  'not-tallied': 'Not tallied',
  'missing-last-tally': 'Missing in last tally',
  'no-price': 'No purchase price',
  'not-valued': 'Not valued',
};

export function readFilters(get: (k: string) => string | null): FilterState {
  const f = {} as FilterState;
  for (const k of FILTER_KEYS) f[k] = get(k) ?? '';
  return f;
}

export function hasFilters(f: FilterState): boolean {
  return FILTER_KEYS.some((k) => k !== 'sort' && k !== 'view' && f[k] !== '');
}

// attention: sets of article ids per attention key, computed on the server.
export function applyFilters<T extends Article>(
  list: T[], f: FilterState, attention: Record<string, string[]>,
): T[] {
  const q = f.q.trim().toLowerCase();
  const att = f.attention ? new Set(attention[f.attention] ?? []) : null;
  const out = list.filter((a) => {
    if (f.type && !a.type.includes(f.type)) return false;
    if (f.metal && !a.metals.some((m) => m.metal === f.metal)) return false;
    if (f.location) {
      if (f.location === '__none') { if (a.location) return false; }
      else if (a.location !== f.location) return false;
    }
    if (f.bill === 'with' && typeof a.invoice !== 'string') return false;
    if (f.bill === 'none' && a.invoice !== null) return false;
    if (f.bill === 'untagged' && a.invoice !== undefined) return false;
    if (f.bill === 'missing' && typeof a.invoice === 'string') return false;
    if (att && !att.has(a.id)) return false;
    if (q) {
      const hay = [a.name, a.notes ?? '', a.location ?? '', ...a.type].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sorted = [...out];
  if (f.sort === 'date') sorted.sort((a, b) => String(b.purchase_date).localeCompare(String(a.purchase_date)));
  else if (f.sort === 'weight') sorted.sort((a, b) => totalGrams(b) - totalGrams(a));
  else sorted.sort((a, b) => a.name.localeCompare(b.name));
  return sorted;
}
