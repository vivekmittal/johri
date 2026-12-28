import { execFile } from 'child_process';
import { promisify } from 'util';
import { config } from './config';

const run = promisify(execFile);
const SEP = '@@C|';

export type ChangeStatus = 'added' | 'updated' | 'removed';
export type ChangeKind = 'article' | 'photo' | 'invoice';

export interface ActivityChange {
  id: string;
  name: string;
  kind: ChangeKind;
  status: ChangeStatus;
}

export interface ActivityMove {
  id: string;
  name: string;
  from?: string;
  to?: string;
  date: string; // YYYY-MM-DD of the commit
}

export interface ActivityTally {
  location: string;
  present: number;
  total: number;
  missing: { id: string; name: string }[];
  note?: string;
}

// Anything that is not a move or a tally: add, bill, photo, update, delete, prices, locations, edit.
export interface ActivityAction {
  action: string;
  id?: string;
  name?: string;
  detail?: string; // bill file, changed fields, metals, location, path
}

export interface ActivityEntry {
  hash: string;
  date: string; // YYYY-MM-DD, as recorded by the committer
  author: string;
  message: string;
  changes: ActivityChange[]; // every piece touched
  moves: ActivityMove[]; // location changes (and first placements)
  tallies: ActivityTally[]; // locker visits
  actions: ActivityAction[]; // other structured actions, read from trailers
  structured: boolean; // commit carries Johri- trailers
  notes: string[]; // "Prices updated", "Locations list updated"
}

export interface ActivityResult {
  entries: ActivityEntry[];
  multipleAuthors: boolean;
  available: boolean; // false when the data folder is not a git repo or git failed
}

interface Options {
  limit?: number;
  articleId?: string;
  names?: Record<string, string>; // article id -> current name
}

async function git(args: string[]): Promise<string> {
  const { stdout } = await run('git', args, {
    cwd: config.data_path,
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout;
}

function statusOf(letter: string): ChangeStatus {
  if (letter.startsWith('A')) return 'added';
  if (letter.startsWith('D')) return 'removed';
  return 'updated';
}

function cleanValue(v: string): string {
  return v.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

export async function getActivity(opts: Options = {}): Promise<ActivityResult> {
  const limit = opts.limit ?? 30;
  const names = opts.names ?? {};
  const nameOf = (id: string) => names[id] ?? id;

  let pathspec: string[] = [];
  if (opts.articleId !== undefined) {
    if (!/^[A-Za-z0-9._-]+$/.test(opts.articleId)) {
      return { entries: [], multipleAuthors: false, available: true };
    }
    pathspec = ['--', `articles/${opts.articleId}.yaml`];
  }

  let statusOut: string;
  let diffOut: string;
  try {
    [statusOut, diffOut] = await Promise.all([
      git([
        'log', '-n', String(limit), '--no-renames', '--date=iso-strict',
        `--format=${SEP}%H|%ad|%an|%s%n%(trailers:key=Johri-Action,key=Johri-Article,key=Johri-From,key=Johri-To,key=Johri-Bill,key=Johri-Fields,key=Johri-Location,key=Johri-Present,key=Johri-Missing,key=Johri-Note,key=Johri-Path,key=Johri-Metals,unfold)`, '--name-status', ...pathspec,
      ]),
      git([
        'log', '-n', String(limit), '--no-renames', '-p', '--unified=0',
        `--format=${SEP}%H`, '--', pathspec.length ? pathspec[1] : 'articles',
      ]),
    ]);
  } catch {
    return { entries: [], multipleAuthors: false, available: false };
  }

  const byHash = new Map<string, ActivityEntry>();
  const structured = new Set<string>(); // commits that carry Johri- trailers
  const groups = new Map<string, Record<string, string>[]>();
  const order: ActivityEntry[] = [];
  let current: ActivityEntry | null = null;

  for (const line of statusOut.split('\n')) {
    if (line.startsWith(SEP)) {
      const [hash, date, author, ...rest] = line.slice(SEP.length).split('|');
      current = {
        hash,
        date: (date ?? '').slice(0, 10),
        author: author ?? '',
        message: rest.join('|'),
        changes: [],
        moves: [],
        tallies: [],
        actions: [],
        structured: false,
        notes: [],
      };
      byHash.set(hash, current);
      order.push(current);
      continue;
    }
    if (!current || !line.trim()) continue;
    const t = line.match(/^Johri-([A-Za-z]+):\s*(.*)$/);
    if (t) {
      const list = groups.get(current.hash) ?? [];
      if (t[1] === 'Action' || list.length === 0) list.push({});
      const g = list[list.length - 1];
      // Missing can repeat, one line per piece.
      g[t[1]] = t[1] === 'Missing' && g.Missing ? `${g.Missing}\n${t[2].trim()}` : t[2].trim();
      groups.set(current.hash, list);
      structured.add(current.hash);
      continue;
    }
    const [letter, file] = line.split('\t');
    if (!file) continue;
    const status = statusOf(letter);
    let m: RegExpMatchArray | null;
    if ((m = file.match(/^articles\/([^/]+)\.ya?ml$/))) {
      current.changes.push({ id: m[1], name: nameOf(m[1]), kind: 'article', status });
    } else if ((m = file.match(/^articles\/photos\/([^/]+)\.[A-Za-z0-9]+$/))) {
      current.changes.push({ id: m[1], name: nameOf(m[1]), kind: 'photo', status });
    } else if ((m = file.match(/^articles\/invoices\/([^/]+)\.[A-Za-z0-9]+$/))) {
      current.changes.push({ id: m[1], name: nameOf(m[1]), kind: 'invoice', status });
    } else if (file === 'prices.ledger') {
      current.notes.push('Prices updated');
    } else if (file === 'locations.yaml') {
      current.notes.push('Locations list updated');
    } else if (file === 'tallies.yaml') {
      current.notes.push('Tallies file edited');
    }
  }

  // Structured commits: read the trailers.
  for (const [hash, list] of groups) {
    const entry = byHash.get(hash);
    if (!entry) continue;
    entry.structured = true;
    for (const g of list) {
      const id = g.Article ?? '';
      const name = nameOf(id);
      const date = entry.date;
      switch (g.Action) {
        case 'move':
          entry.moves.push({ id, name, date, from: g.From || undefined, to: g.To && g.To !== 'none' ? g.To : undefined });
          break;
        case 'add':
          if (g.To) entry.moves.push({ id, name, date, to: g.To });
          else entry.actions.push({ action: 'add', id, name });
          break;
        case 'bill':
          entry.actions.push({ action: 'bill', id, name, detail: g.Bill });
          break;
        case 'photo':
          entry.actions.push({ action: 'photo', id, name });
          break;
        case 'update':
          entry.actions.push({ action: 'update', id, name, detail: g.Fields });
          break;
        case 'delete':
          entry.actions.push({ action: 'delete', id, name });
          break;
        case 'prices':
          entry.actions.push({ action: 'prices', detail: g.Metals });
          break;
        case 'locations':
          entry.actions.push({ action: 'locations', detail: g.Location });
          break;
        case 'edit':
          entry.actions.push({ action: 'edit', detail: g.Path });
          break;
        case 'tally': {
          const missingIds = g.Missing ? g.Missing.split('\n').filter(Boolean) : [];
          const present = Number(g.Present) || 0;
          entry.tallies.push({
            location: g.Location ?? '',
            present,
            total: present + missingIds.length,
            missing: missingIds.map((mid) => ({ id: mid, name: nameOf(mid) })),
            note: g.Note || undefined,
          });
          break;
        }
        default:
          if (g.Action) entry.actions.push({ action: g.Action, id: id || undefined, name: id ? name : undefined });
      }
    }
  }

  // Location moves for older commits without trailers: only the -location:/+location: lines of article diffs.
  current = null;
  let fileId: string | null = null;
  let oldLoc: string | undefined;
  let newLoc: string | undefined;
  const flush = () => {
    if (current && fileId && (oldLoc !== undefined || newLoc !== undefined) && oldLoc !== newLoc) {
      current.moves.push({ id: fileId, name: nameOf(fileId), date: current.date, from: oldLoc, to: newLoc });
    }
    oldLoc = undefined;
    newLoc = undefined;
  };
  for (const line of diffOut.split('\n')) {
    if (line.startsWith(SEP)) {
      flush();
      fileId = null;
      const h = line.slice(SEP.length).split('|')[0];
      current = structured.has(h) ? null : byHash.get(h) ?? null;
    } else if (line.startsWith('diff --git ')) {
      flush();
      const m = line.match(/ b\/articles\/([^/]+)\.ya?ml$/) ?? line.match(/ a\/articles\/([^/]+)\.ya?ml /);
      fileId = m ? m[1] : null;
    } else if (line.startsWith('-location:')) {
      oldLoc = cleanValue(line.slice('-location:'.length)) || undefined;
    } else if (line.startsWith('+location:')) {
      newLoc = cleanValue(line.slice('+location:'.length)) || undefined;
    }
  }
  flush();

  const entries = order.slice(0, limit);
  const multipleAuthors = new Set(entries.map((e) => e.author)).size > 1;
  return { entries, multipleAuthors, available: true };
}

export function describeMove(m: ActivityMove): string {
  if (m.from && m.to) return `Moved ${m.name} from ${m.from} to ${m.to}`;
  if (m.to) return `Placed ${m.name} in ${m.to}`;
  return `Removed ${m.name} from ${m.from}`;
}

export { formatDay } from './format';
