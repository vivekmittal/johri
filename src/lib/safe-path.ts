import path from 'path';
import { config } from './config';

// Article ids and upload names: lowercase letters, digits and dashes only.
export const STEM_RE = /^[a-z0-9][a-z0-9-]{0,99}$/;

export function isValidStem(s: unknown): s is string {
  return typeof s === 'string' && STEM_RE.test(s);
}

// Clean a free-form name into a safe file stem. Returns '' if nothing is left.
export function safeStem(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
    .replace(/-+$/g, '');
}

// Throws unless `target` sits directly inside `dir`.
export function assertDirectlyIn(dir: string, target: string): void {
  if (path.dirname(path.resolve(target)) !== path.resolve(dir)) {
    throw new Error('Path escapes the target folder');
  }
}

const FIXED_FILES = new Set(['prices.ledger', 'locations.yaml', 'tallies.yaml']);

// The only files the raw editor may touch. Returns an absolute path or null.
export function resolveDataFile(rel: string): string | null {
  if (typeof rel !== 'string' || rel.includes('\0') || rel.includes('\\')) return null;
  let ok = FIXED_FILES.has(rel);
  if (!ok) {
    const m = rel.match(/^articles\/([^/]+)\.ya?ml$/);
    ok = !!m && STEM_RE.test(m[1]);
  }
  if (!ok) return null;
  const dataPath = path.resolve(config.data_path);
  const result = path.join(dataPath, rel);
  const relative = path.relative(dataPath, result);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return result;
}
