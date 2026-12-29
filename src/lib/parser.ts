import yaml from 'js-yaml';
import { Article, MetalComponent, PriceEntry } from '@/types';

export function parseArticle(content: string, filename: string): Article {
  const data = yaml.load(content) as Record<string, unknown>;
  const metals = (data.metals as MetalComponent[]) || [];

  // Derive total purchase_price from metals if they have individual prices,
  // otherwise fall back to the top-level purchase_price field.
  const metalTotal = metals.reduce((s, m) => s + (m.purchase_price ?? 0), 0);
  const topLevel = data.purchase_price as number | undefined;
  const purchase_price = metalTotal > 0 ? metalTotal : (topLevel ?? 0);

  return {
    id: (data.id as string) || filename.replace('.yaml', '').replace('.yml', ''),
    name: data.name as string,
    type: Array.isArray(data.type) ? (data.type as string[]) : [data.type as string],
    purchase_date: String(data.purchase_date),
    purchase_price,
    metals,
    photo: data.photo as string | undefined,
    location: data.location as string | undefined,
    invoice: 'invoice' in data ? (data.invoice as string | null) : undefined,
    notes: data.notes as string | undefined,
  };
}

export function parsePricesLedger(content: string): PriceEntry[] {
  // Format: P 2025/06/17 23:49:00 GOLD 10000 INR
  const lines = content.split('\n').filter((l) => l.trim().startsWith('P '));
  return lines
    .map((line) => {
      const parts = line.trim().split(/\s+/);
      const [, date, time, metal, price, currency] = parts;
      return {
        // Read as UTC so the day matches purchase dates in every time zone.
        date: new Date(`${date.replace(/\//g, '-')}T${time}Z`),
        metal,
        price: parseFloat(price),
        currency: currency || 'INR',
        source: 'ledger' as const,
      };
    })
    .filter((e) => !isNaN(e.price));
}
