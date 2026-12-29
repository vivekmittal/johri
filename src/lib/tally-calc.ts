// Pure tally maths: last tally per location, last seen per piece, attention lists.
import { Article, TallyEntry } from '@/types';

export const STALE_DAYS = 180;

export interface TallyIndex {
  lastByLocation: Record<string, TallyEntry>;
  lastSeen: Record<string, string>; // article id -> ISO date of latest tally where it was present
}

export function indexTallies(tallies: TallyEntry[]): TallyIndex {
  const sorted = [...tallies].sort((a, b) => a.date.localeCompare(b.date));
  const lastByLocation: Record<string, TallyEntry> = {};
  const lastSeen: Record<string, string> = {};
  for (const t of sorted) {
    lastByLocation[t.location] = t;
    for (const id of t.present) lastSeen[id] = t.date;
  }
  return { lastByLocation, lastSeen };
}

export interface Attention {
  noBillTag: string[];
  noPhoto: string[];
  noLocation: string[];
  missingLastTally: string[];
  notTallied: string[]; // never tallied, tally older than 180 days, or not listed in the last tally
}

export function computeAttention(articles: Article[], idx: TallyIndex, now = new Date()): Attention {
  const out: Attention = { noBillTag: [], noPhoto: [], noLocation: [], missingLastTally: [], notTallied: [] };
  const cutoff = now.getTime() - STALE_DAYS * 86400000;
  for (const a of articles) {
    if (a.invoice === undefined) out.noBillTag.push(a.id);
    if (!a.photo) out.noPhoto.push(a.id);
    if (!a.location) { out.noLocation.push(a.id); continue; }
    const last = idx.lastByLocation[a.location];
    if (last && last.missing.includes(a.id)) {
      out.missingLastTally.push(a.id);
    } else if (!last || new Date(last.date).getTime() < cutoff || !last.present.includes(a.id)) {
      out.notTallied.push(a.id);
    }
  }
  return out;
}

// ── Audit views: what was tallied, when and where ────────────────────────────

export type TallyResult = 'present' | 'missing';

export interface PieceVisit {
  date: string;       // ISO timestamp
  location: string;
  result: TallyResult;
  note?: string;
}

export interface VisitLine { id: string; result: TallyResult }

export interface Visit {
  date: string;
  location: string;
  note?: string;
  present: number;
  total: number;
  lines: VisitLine[]; // missing first
}

export interface PieceTally {
  last: PieceVisit | null; // latest visit that listed the piece
  visits: number;          // number of visits that listed it
}

const newestFirst = (tallies: TallyEntry[]) => [...tallies].sort((a, b) => b.date.localeCompare(a.date));

// One line per piece, even if a hand-edited file lists an id twice. Present wins.
function visitLines(t: TallyEntry): VisitLine[] {
  const present = new Set(t.present);
  const missing = new Set(t.missing.filter((id) => !present.has(id)));
  return [
    ...[...missing].map((id): VisitLine => ({ id, result: 'missing' })),
    ...[...present].map((id): VisitLine => ({ id, result: 'present' })),
  ];
}

export function listVisits(tallies: TallyEntry[]): Visit[] {
  return newestFirst(tallies).map((t) => {
    const lines = visitLines(t);
    return {
      date: t.date,
      location: t.location,
      ...(t.note ? { note: t.note } : {}),
      present: lines.filter((l) => l.result === 'present').length,
      total: lines.length,
      lines,
    };
  });
}

// article id -> every visit that listed it, newest first
export function visitsByPiece(tallies: TallyEntry[]): Map<string, PieceVisit[]> {
  const out = new Map<string, PieceVisit[]>();
  for (const v of listVisits(tallies)) {
    for (const { id, result } of v.lines) {
      if (!out.has(id)) out.set(id, []);
      out.get(id)!.push({ date: v.date, location: v.location, result, ...(v.note ? { note: v.note } : {}) });
    }
  }
  return out;
}

export function pieceTallies(ids: string[], tallies: TallyEntry[]): Record<string, PieceTally> {
  const byPiece = visitsByPiece(tallies);
  return Object.fromEntries(ids.map((id) => {
    const visits = byPiece.get(id) ?? [];
    return [id, { last: visits[0] ?? null, visits: visits.length }];
  }));
}
