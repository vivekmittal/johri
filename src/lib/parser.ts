import yaml from 'js-yaml';
import { Article, PriceEntry } from '@/types';

export function parseArticle(content: string, filename: string): Article {
  const data = yaml.load(content) as Record<string, unknown>;
  return {
    id: (data.id as string) || filename.replace('.yaml', ''),
    name: data.name as string,
    type: Array.isArray(data.type) ? (data.type as string[]) : [data.type as string],
    purchase_date: String(data.purchase_date),
    purchase_price: data.purchase_price as number,
    metals: (data.metals as Article['metals']) || [],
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
      // P date time metal price currency
      const [, date, time, metal, price, currency] = parts;
      return {
        date: new Date(`${date.replace(/\//g, '-')}T${time}`),
        metal,
        price: parseFloat(price),
        currency: currency || 'INR',
      };
    })
    .filter((e) => !isNaN(e.price));
}
