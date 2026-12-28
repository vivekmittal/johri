// Location kinds and slugs. Pure helpers, safe for server and client code.
import { LocationKind } from '@/types';

export const KIND_LABEL: Record<LocationKind, string> = {
  bank: 'Bank locker',
  home: 'Home',
  worn: 'Worn',
  place: 'Place',
};

export const KIND_ORDER: LocationKind[] = ['bank', 'home', 'worn', 'place'];

// Colours used for kinds in bars and chips.
export const KIND_COLOR: Record<LocationKind, string> = {
  bank: '#83e5f5',
  home: '#ffcc87',
  worn: '#bbabfc',
  place: '#a4e4b9',
};

export function inferKind(name: string): LocationKind {
  const n = name.toLowerCase();
  if (n.includes('locker') || n.includes('bank')) return 'bank';
  if (n.includes('home')) return 'home';
  if (n.includes('wear')) return 'worn';
  return 'place';
}

// Accepts the words an owner might type in locations.yaml `kinds:`.
export function parseKind(v: unknown): LocationKind | null {
  if (typeof v !== 'string') return null;
  switch (v.trim().toLowerCase()) {
    case 'bank': case 'locker': case 'bank-locker': case 'bank_locker': return 'bank';
    case 'home': case 'house': return 'home';
    case 'worn': case 'wear': case 'wearing': return 'worn';
    case 'place': case 'city': case 'other': return 'place';
    default: return null;
  }
}

export function kindOf(name: string, overrides?: Record<string, string>): LocationKind {
  return parseKind(overrides?.[name]) ?? inferKind(name);
}

export function locationSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
