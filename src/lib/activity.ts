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
}

export interface ActivityEntry {
  hash: string;
  date: string; // YYYY-MM-DD, as recorded by the committer
  author: string;
  message: string;
  changes: ActivityChange[]; // every piece touched
  moves: ActivityMove[]; // location changes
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
        `--format=${SEP}%H|%ad|%an|%s`, '--name-status', ...pathspec,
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
        notes: [],
      };
      byHash.set(hash, current);
      order.push(current);
      continue;
    }
    if (!current || !line.trim()) continue;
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
    }
  }

  // Location moves: only the -location:/+location: lines of article diffs.
  current = null;
  let fileId: string | null = null;
  let oldLoc: string | undefined;
  let newLoc: string | undefined;
  const flush = () => {
    if (current && fileId && (oldLoc !== undefined || newLoc !== undefined) && oldLoc !== newLoc) {
      current.moves.push({ id: fileId, name: nameOf(fileId), from: oldLoc, to: newLoc });
    }
    oldLoc = undefined;
    newLoc = undefined;
  };
  for (const line of diffOut.split('\n')) {
    if (line.startsWith(SEP)) {
      flush();
      fileId = null;
      current = byHash.get(line.slice(SEP.length).split('|')[0]) ?? null;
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

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-12-28" -> "28 Dec 2026"
export function formatDay(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}
