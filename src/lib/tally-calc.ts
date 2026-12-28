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
