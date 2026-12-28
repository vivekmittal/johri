// Numbers for the Register page. No prices here: the register is about weights and places.
import { Article, LocationKind } from '@/types';
import { KIND_ORDER } from './locations';
import { NO_LOCATION } from './register';

const r1 = (n: number) => Math.round(n * 10) / 10;

export function pureGold(a: Article): number {
  return a.metals.reduce(
    (s, m) => s + (m.metal === 'GOLD' && m.karat ? (m.weight_grams ?? 0) * m.karat / 24 : 0), 0);
}

// Metal weight used for "heaviest": gold, silver and platinum grams (diamonds are in carats).
export function totalGrams(a: Article): number {
  return a.metals.reduce((s, m) => s + (m.metal === 'DIAMOND' ? 0 : m.weight_grams ?? 0), 0);
}

export interface KaratSlice { karat: number; grams: number; pure: number }
export interface LocationSlice { name: string; kind: LocationKind; pure: number }

export interface RegisterStats {
  pieces: number;
  pureGold: number;
  karats: KaratSlice[];
  diamondCarats: number;
  silverGrams: number;
  platinumGrams: number;
  withBill: number;
  missingBill: number; // no bill + not tagged
  goldByLocation: LocationSlice[];
  goldByKind: { kind: LocationKind; pure: number; pct: number }[];
}

export function computeStats(articles: Article[], kinds: Record<string, LocationKind>): RegisterStats {
  const karats = new Map<number, KaratSlice>();
  const byLoc = new Map<string, number>();
  let diamond = 0, silver = 0, platinum = 0, withBill = 0;
  for (const a of articles) {
    for (const m of a.metals) {
      if (m.metal === 'GOLD' && m.karat) {
        const k = karats.get(m.karat) ?? { karat: m.karat, grams: 0, pure: 0 };
        k.grams += m.weight_grams ?? 0;
        k.pure += (m.weight_grams ?? 0) * m.karat / 24;
        karats.set(m.karat, k);
      } else if (m.metal === 'SILVER') silver += m.weight_grams ?? 0;
      else if (m.metal === 'PLATINUM') platinum += m.weight_grams ?? 0;
      else if (m.metal === 'DIAMOND') diamond += m.weight_carats ?? 0;
    }
    if (typeof a.invoice === 'string') withBill++;
    const p = pureGold(a);
    if (p > 0) byLoc.set(a.location || NO_LOCATION, (byLoc.get(a.location || NO_LOCATION) ?? 0) + p);
  }
  const goldByLocation: LocationSlice[] = [...byLoc.entries()].map(([name, pure]) => ({
    name, pure, kind: kinds[name] ?? 'place',
  })).sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || b.pure - a.pure);
  const total = goldByLocation.reduce((s, l) => s + l.pure, 0);
  const goldByKind = KIND_ORDER.map((kind) => {
    const pure = goldByLocation.filter((l) => l.kind === kind).reduce((s, l) => s + l.pure, 0);
    return { kind, pure, pct: total ? (pure / total) * 100 : 0 };
  }).filter((k) => k.pure > 0);
  const karatList = [...karats.values()].sort((a, b) => b.karat - a.karat)
    .map((k) => ({ ...k, grams: r1(k.grams) }));
  return {
    pieces: articles.length,
    pureGold: r1(total),
    karats: karatList,
    diamondCarats: r1(diamond),
    silverGrams: r1(silver),
    platinumGrams: r1(platinum),
    withBill,
    missingBill: articles.length - withBill,
    goldByLocation,
    goldByKind,
  };
}

export interface Moments {
  onThisDay: { article: Article; years: number }[];
  upcoming: { article: Article; years: number; days: number } | null;
  newest: Article | null;
  heaviest: Article | null;
  oldest: Article | null;
}

function parts(d: string): [number, number, number] | null {
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function computeMoments(articles: Article[], now = new Date()): Moments {
  const dated = articles.filter((a) => parts(a.purchase_date));
  const y = now.getFullYear(), mo = now.getMonth() + 1, d = now.getDate();
  const onThisDay = dated
    .filter((a) => { const p = parts(a.purchase_date)!; return p[1] === mo && p[2] === d && p[0] < y; })
    .map((a) => ({ article: a, years: y - parts(a.purchase_date)![0] }))
    .sort((a, b) => b.years - a.years);

  let upcoming: Moments['upcoming'] = null;
  if (onThisDay.length === 0) {
    const today = Date.UTC(y, mo - 1, d);
    for (const a of dated) {
      const p = parts(a.purchase_date)!;
      let year = y;
      let when = Date.UTC(year, p[1] - 1, p[2]);
      if (when <= today) { year++; when = Date.UTC(year, p[1] - 1, p[2]); }
      if (p[0] >= year) continue;
      const days = Math.round((when - today) / 86400000);
      if (!upcoming || days < upcoming.days) upcoming = { article: a, years: year - p[0], days };
    }
  }
  const byDate = [...dated].sort((a, b) => String(a.purchase_date).localeCompare(String(b.purchase_date)));
  const heavy = [...articles].filter((a) => totalGrams(a) > 0).sort((a, b) => totalGrams(b) - totalGrams(a));
  return {
    onThisDay,
    upcoming,
    newest: byDate[byDate.length - 1] ?? null,
    oldest: byDate[0] ?? null,
    heaviest: heavy[0] ?? null,
  };
}
