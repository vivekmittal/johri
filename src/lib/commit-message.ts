// Builds structured commit messages: a human subject line plus git trailers
// (`Johri-<Key>: <value>`) that src/lib/activity.ts parses back.
import { Article } from '@/types';

export type ActionName =
  | 'add' | 'move' | 'bill' | 'photo' | 'update' | 'delete'
  | 'prices' | 'locations' | 'tally' | 'edit';

export interface CommitAction {
  action: ActionName;
  subject: string;
  trailers: [string, string][]; // without the "Action" line; it is added by formatCommit
}

const PRIORITY: ActionName[] = ['add', 'delete', 'move', 'bill', 'photo', 'update', 'tally', 'prices', 'locations', 'edit'];

export function sanitize(v: string): string {
  return String(v).replace(/[\r\n]+/g, ' ').trim().slice(0, 200);
}

type Rec = Record<string, unknown>;

function isEmpty(v: unknown): boolean {
  return v === undefined || v === null || v === '';
}

function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') {
    const o = v as Rec;
    return `{${Object.keys(o).sort().filter((k) => !isEmpty(o[k])).map((k) => `${k}:${stable(o[k])}`).join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

function same(a: unknown, b: unknown): boolean {
  if (isEmpty(a) && isEmpty(b)) return true;
  return stable(a) === stable(b);
}

function locOf(a: Article | null): string {
  return a?.location ? sanitize(a.location) : '';
}

function nameOf(a: Article | null, b: Article | null): string {
  return sanitize(a?.name || b?.name || a?.id || b?.id || 'article');
}

export function describeArticleChange(before: Article | null, after: Article | null): CommitAction[] {
  const id = sanitize((after ?? before)?.id ?? '');
  const name = nameOf(after, before);
  const base: [string, string][] = [['Article', id]];

  if (!before && !after) return [];
  if (!before && after) {
    const to = locOf(after);
    return [{
      action: 'add',
      subject: to ? `Add: ${name} at ${to}` : `Add: ${name}`,
      trailers: to ? [...base, ['To', to]] : base,
    }];
  }
  if (before && !after) {
    return [{ action: 'delete', subject: `Delete: ${name}`, trailers: base }];
  }

  const b = before as unknown as Rec;
  const a = after as unknown as Rec;
  const actions: CommitAction[] = [];

  const from = locOf(before);
  const to = locOf(after);
  if (from !== to) {
    const trailers: [string, string][] = [...base];
    if (from) trailers.push(['From', from]);
    trailers.push(['To', to || 'none']);
    const subject = !from ? `Place: ${name} in ${to}`
      : !to ? `Move: ${name}, ${from} -> none`
      : `Move: ${name}, ${from} -> ${to}`;
    actions.push({ action: 'move', subject, trailers });
  }

  const extraFields: string[] = [];
  if (!same(b.invoice, a.invoice)) {
    if (a.invoice === undefined) {
      extraFields.push('invoice');
    } else {
      const file = a.invoice === null || a.invoice === '' ? 'none' : sanitize(String(a.invoice));
      actions.push({
        action: 'bill',
        subject: file === 'none' ? `Bill: ${name}, no bill` : `Bill: ${name}, ${file}`,
        trailers: [...base, ['Bill', file]],
      });
    }
  }

  if (!same(b.photo, a.photo)) {
    if (isEmpty(a.photo)) extraFields.push('photo');
    else actions.push({ action: 'photo', subject: `Photo: ${name}`, trailers: base });
  }

  const skip = new Set(['id', 'location', 'invoice', 'photo']);
  const keys = Array.from(new Set([...Object.keys(b), ...Object.keys(a)])).filter((k) => !skip.has(k));
  const changed = [...keys.filter((k) => !same(b[k], a[k])), ...extraFields];
  if (changed.length) {
    const list = changed.join(', ');
    actions.push({ action: 'update', subject: `Update: ${name}, ${list}`, trailers: [...base, ['Fields', list]] });
  }
  return actions;
}

// Fallback when old or new YAML cannot be parsed.
export function rawUpdateAction(id: string, name?: string): CommitAction {
  const n = sanitize(name || id);
  return { action: 'update', subject: `Update: ${n}, raw`, trailers: [['Article', sanitize(id)], ['Fields', 'raw']] };
}

function priceLines(text: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of text.split('\n')) {
    const m = line.trim().match(/^P\s+(\d{4})[/-](\d{2})[/-](\d{2})(?:\s+[\d:]+)?\s+(\S+)\s+(\S+)/);
    if (m) out.set(line.trim(), `${m[1]}-${m[2]}-${m[3]}|${m[4]}`);
  }
  return out;
}

export function describePricesChange(oldText: string, newText: string): CommitAction[] {
  const before = priceLines(oldText);
  const added: string[] = [];
  for (const [line, key] of priceLines(newText)) if (!before.has(line)) added.push(key);
  if (!added.length) {
    return [{ action: 'prices', subject: 'Prices: edit prices.ledger', trailers: [] }];
  }
  const metals = Array.from(new Set(added.map((k) => k.split('|')[1])));
  const dates = Array.from(new Set(added.map((k) => k.split('|')[0]))).sort();
  const dateText = dates.length > 3 ? `${dates[0]} to ${dates[dates.length - 1]}` : dates.join(', ');
  return [{
    action: 'prices',
    subject: `Prices: ${metals.join(', ')} on ${dateText}`,
    trailers: [['Metals', metals.join(', ')]],
  }];
}

export function locationsAction(added?: string): CommitAction {
  return added
    ? { action: 'locations', subject: `Locations: add ${sanitize(added)}`, trailers: [['Location', sanitize(added)]] }
    : { action: 'locations', subject: 'Locations: update list', trailers: [] };
}

export function editAction(path: string): CommitAction {
  const p = sanitize(path);
  return { action: 'edit', subject: `Edit: ${p}`, trailers: [['Path', p]] };
}

export function billAction(name: string, file: string): CommitAction {
  const n = sanitize(name);
  const f = sanitize(file);
  return { action: 'bill', subject: `Bill: ${n}, ${f}`, trailers: [['Article', sanitize(name)], ['Bill', f]] };
}

export function photoAction(name: string, id?: string): CommitAction {
  return { action: 'photo', subject: `Photo: ${sanitize(name)}`, trailers: [['Article', sanitize(id ?? name)]] };
}

// A locker visit. `missing` are article ids not found at the location.
export function tallyAction(location: string, presentCount: number, missing: string[], note?: string): CommitAction {
  const loc = sanitize(location);
  const total = presentCount + missing.length;
  const subject = missing.length === 0
    ? `Tally: ${loc}, all ${total} present`
    : `Tally: ${loc}, ${presentCount} of ${total} present`;
  const trailers: [string, string][] = [['Location', loc], ['Present', String(presentCount)]];
  for (const id of missing) trailers.push(['Missing', sanitize(id)]);
  const n = note ? sanitize(note) : '';
  if (n) trailers.push(['Note', n]);
  return { action: 'tally', subject, trailers };
}

export function formatCommit(actions: CommitAction[]): string {
  if (!actions.length) return 'Edit: data';
  const ranked = [...actions].sort((x, y) => PRIORITY.indexOf(x.action) - PRIORITY.indexOf(y.action));
  const extra = actions.length - 1;
  const subject = ranked[0].subject + (extra > 0 ? ` (+${extra} more)` : '');
  const lines: string[] = [];
  for (const a of actions) {
    lines.push(`Johri-Action: ${a.action}`);
    for (const [k, v] of a.trailers) lines.push(`Johri-${k}: ${sanitize(v)}`);
  }
  return `${subject}\n\n${lines.join('\n')}`;
}
