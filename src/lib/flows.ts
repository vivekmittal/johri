// Flows between places and the trail of one piece. Built from activity moves.
import { ActivityMove } from './activity';

export interface Flow { from: string; to: string; count: number }

export function dateDaysAgo(days: number, now = new Date()): string {
  const d = new Date(now.getTime() - days * 86400000);
  return d.toISOString().slice(0, 10);
}

export function computeFlows(moves: ActivityMove[], sinceDate: string): Flow[] {
  const map = new Map<string, Flow>();
  for (const m of moves) {
    if (!m.from || !m.to || m.date < sinceDate) continue;
    const key = `${m.from}\u0000${m.to}`;
    const f = map.get(key) ?? { from: m.from, to: m.to, count: 0 };
    f.count++;
    map.set(key, f);
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.from.localeCompare(b.from));
}

export interface TrailStop { location: string; start: string; end?: string; duration: string; current: boolean }

function monthsBetween(a: string, b: string): number {
  const [ay, am, ad] = a.slice(0, 10).split('-').map(Number);
  const [by, bm, bd] = b.slice(0, 10).split('-').map(Number);
  let m = (by - ay) * 12 + (bm - am);
  if (bd < ad) m--;
  return Math.max(0, m);
}

export function formatDuration(start: string, end: string): string {
  const months = monthsBetween(start, end);
  if (months >= 12) {
    const y = Math.floor(months / 12), m = months % 12;
    return m ? `${y}y ${m}m` : `${y}y`;
  }
  if (months > 0) return `${months}m`;
  const days = Math.max(0, Math.round((Date.parse(end.slice(0, 10)) - Date.parse(start.slice(0, 10))) / 86400000));
  return `${days}d`;
}

// `moves` of one piece in any order; entries from git come newest first, so ties keep that order reversed.
export function buildTrail(
  moves: ActivityMove[], purchaseDate: string, currentLocation: string | undefined, today = new Date(),
): TrailStop[] {
  const now = today.toISOString().slice(0, 10);
  const ordered = moves.map((m, i) => ({ m, i })).sort((a, b) => a.m.date.localeCompare(b.m.date) || b.i - a.i).map((x) => x.m);
  const stops: { location: string; start: string }[] = [];
  if (ordered.length > 0 && ordered[0].from) {
    stops.push({ location: ordered[0].from, start: purchaseDate || ordered[0].date });
  }
  for (const m of ordered) {
    if (m.to) stops.push({ location: m.to, start: m.date });
  }
  if (stops.length === 0) {
    return currentLocation
      ? [{ location: currentLocation, start: purchaseDate, duration: '', current: true }]
      : [];
  }
  return stops.map((s, i) => {
    const next = stops[i + 1];
    const current = !next;
    return {
      location: s.location, start: s.start, end: next?.start, current,
      duration: current ? '' : formatDuration(s.start, next.start),
    };
  }).map((s) => (s.current ? { ...s, duration: formatDuration(s.start, now) } : s));
}
