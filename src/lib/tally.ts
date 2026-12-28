// Locker tallies, stored in tallies.yaml (a list of visits) in the data folder.
import path from 'path';
import fs from 'fs/promises';
import yaml from 'js-yaml';
import { TallyEntry } from '@/types';
import { config } from './config';
import { commitData } from './git';
import { formatCommit, tallyAction } from './commit-message';

export const TALLIES_FILE = 'tallies.yaml';

export async function getTallies(): Promise<TallyEntry[]> {
  let text: string;
  try {
    text = await fs.readFile(path.join(config.data_path, TALLIES_FILE), 'utf-8');
  } catch {
    return [];
  }
  try {
    const parsed = yaml.load(text);
    const list = Array.isArray(parsed) ? parsed : [];
    const out: TallyEntry[] = [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Record<string, unknown>;
      // js-yaml turns unquoted timestamps into Date objects.
      const date = r.date instanceof Date ? r.date.toISOString() : String(r.date ?? '');
      if (!date || typeof r.location !== 'string') continue;
      const ids = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
      out.push({
        date,
        location: r.location,
        present: ids(r.present),
        missing: ids(r.missing),
        ...(typeof r.note === 'string' && r.note ? { note: r.note } : {}),
      });
    }
    return out;
  } catch {
    return [];
  }
}

// Appends one visit to tallies.yaml and commits it.
export async function addTally(entry: Omit<TallyEntry, 'date'>): Promise<TallyEntry> {
  const full: TallyEntry = { date: new Date().toISOString(), ...entry };
  if (!full.note) delete full.note;
  const all = [...(await getTallies()), full];
  const content = yaml.dump(all, { lineWidth: -1 });
  await fs.writeFile(path.join(config.data_path, TALLIES_FILE), content, 'utf-8');
  await commitData(formatCommit([tallyAction(full.location, full.present.length, full.missing, full.note)]));
  return full;
}
