import { Article } from '@/types';

export const NO_LOCATION = 'No location';

const r1 = (n: number) => Math.round(n * 100) / 100;

export function metalSummary(a: Article): string {
  const gold = new Map<number, number>();
  let silver = 0;
  let platinum = 0;
  let carats = 0;
  for (const m of a.metals) {
    if (m.metal === 'GOLD') gold.set(m.karat ?? 0, (gold.get(m.karat ?? 0) ?? 0) + (m.weight_grams ?? 0));
    else if (m.metal === 'SILVER') silver += m.weight_grams ?? 0;
    else if (m.metal === 'PLATINUM') platinum += m.weight_grams ?? 0;
    else if (m.metal === 'DIAMOND') carats += m.weight_carats ?? 0;
  }
  const parts: string[] = [];
  for (const [k, g] of [...gold.entries()].sort((x, y) => y[0] - x[0])) {
    parts.push(`${k ? `${k}K ` : ''}gold ${r1(g)} g`);
  }
  if (silver) parts.push(`silver ${r1(silver)} g`);
  if (platinum) parts.push(`platinum ${r1(platinum)} g`);
  if (carats) parts.push(`${r1(carats)} ct diamond`);
  return parts.join(' + ');
}

export function goldGrams(a: Article): number {
  return a.metals.reduce((s, m) => s + (m.metal === 'GOLD' ? m.weight_grams ?? 0 : 0), 0);
}

export interface RegisterTotals {
  pieces: number;
  goldByKarat: { karat: number; grams: number }[];
  diamondCarats: number;
  silverGrams: number;
  platinumGrams: number;
  withBill: number;
  noBill: number;
  notTagged: number;
}

export function computeTotals(articles: Article[]): RegisterTotals {
  const gold = new Map<number, number>();
  const t: RegisterTotals = {
    pieces: articles.length, goldByKarat: [], diamondCarats: 0, silverGrams: 0,
    platinumGrams: 0, withBill: 0, noBill: 0, notTagged: 0,
  };
  for (const a of articles) {
    for (const m of a.metals) {
      if (m.metal === 'GOLD') gold.set(m.karat ?? 0, (gold.get(m.karat ?? 0) ?? 0) + (m.weight_grams ?? 0));
      else if (m.metal === 'SILVER') t.silverGrams += m.weight_grams ?? 0;
      else if (m.metal === 'PLATINUM') t.platinumGrams += m.weight_grams ?? 0;
      else if (m.metal === 'DIAMOND') t.diamondCarats += m.weight_carats ?? 0;
    }
    if (typeof a.invoice === 'string') t.withBill++;
    else if (a.invoice === null) t.noBill++;
    else t.notTagged++;
  }
  t.goldByKarat = [...gold.entries()].sort((x, y) => y[0] - x[0]).map(([karat, grams]) => ({ karat, grams: r1(grams) }));
  t.diamondCarats = r1(t.diamondCarats);
  t.silverGrams = r1(t.silverGrams);
  t.platinumGrams = r1(t.platinumGrams);
  return t;
}

export interface LocationGroup {
  name: string;
  pieces: Article[];
  goldGrams: number;
}

// Locations from locations.yaml plus any used by articles; "No location" if some piece has none.
export function groupByLocation(articles: Article[], known: string[]): LocationGroup[] {
  const map = new Map<string, Article[]>();
  for (const l of known) map.set(l, []);
  for (const a of articles) {
    const key = a.location || NO_LOCATION;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(a);
  }
  return [...map.entries()]
    .filter(([name, pieces]) => name !== NO_LOCATION || pieces.length > 0)
    .map(([name, pieces]) => ({
      name,
      pieces: pieces.sort((a, b) => a.name.localeCompare(b.name)),
      goldGrams: r1(pieces.reduce((s, a) => s + goldGrams(a), 0)),
    }))
    .sort((a, b) => b.pieces.length - a.pieces.length || a.name.localeCompare(b.name));
}
