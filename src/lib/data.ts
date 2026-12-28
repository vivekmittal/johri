import path from 'path';
import fs from 'fs/promises';
import yaml from 'js-yaml';
import { Article, LocationKind, PriceEntry } from '@/types';
import { kindOf } from './locations';
import { parseArticle, parsePricesLedger } from './parser';
import { config } from './config';
import { deriveMetalPricesFromArticles } from './calculator';
import { isValidStem } from './safe-path';
import { commitData } from './git';
import { describeArticleChange, formatCommit, locationsAction, rawUpdateAction } from './commit-message';

const DATA_PATH = config.data_path;

export async function getArticles(): Promise<Article[]> {
  const articlesDir = path.join(DATA_PATH, 'articles');
  let files: string[];
  try {
    files = await fs.readdir(articlesDir);
  } catch {
    return [];
  }

  const yamlFiles = files.filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'));

  const articles = await Promise.all(
    yamlFiles.map(async (file) => {
      try {
        const content = await fs.readFile(path.join(articlesDir, file), 'utf-8');
        return parseArticle(content, file);
      } catch {
        return null;
      }
    })
  );

  return articles.filter((a): a is Article => a !== null);
}

export async function getArticleById(id: string): Promise<Article | null> {
  if (!isValidStem(id)) return null;
  const articlesDir = path.join(DATA_PATH, 'articles');
  const candidates = [`${id}.yaml`, `${id}.yml`];

  for (const filename of candidates) {
    try {
      const content = await fs.readFile(path.join(articlesDir, filename), 'utf-8');
      return parseArticle(content, filename);
    } catch {
      // try next
    }
  }

  // Fallback: scan all files and match by id field
  const all = await getArticles();
  return all.find((a) => a.id === id) ?? null;
}

export async function getPriceHistory(): Promise<PriceEntry[]> {
  const ledgerPath = path.join(DATA_PATH, 'prices.ledger');
  try {
    const content = await fs.readFile(ledgerPath, 'utf-8');
    return parsePricesLedger(content);
  } catch {
    return [];
  }
}

/**
 * Returns price history enriched with prices derived from article purchase data.
 *
 * Derived entries fill gaps where the ledger has no data (e.g. before the first
 * ledger entry). Explicit ledger entries always win — they are appended after
 * derived entries so they overwrite any same-date derived value in getPricesAsOf.
 */
export async function getEnrichedPriceHistory(articles: Article[]): Promise<PriceEntry[]> {
  const [ledger, derived] = await Promise.all([
    getPriceHistory(),
    Promise.resolve(deriveMetalPricesFromArticles(articles)),
  ]);
  // Derived first, ledger second — getPricesAsOf sorts by date and last wins,
  // so ledger entries on the same date take precedence over derived ones.
  return [...derived, ...ledger];
}

// Generates a URL-safe id from a name
function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Write article YAML to disk. The photo field (if any) must already be saved separately
// via POST /api/photos/upload before calling this.
export async function writeArticle(article: Article): Promise<Article> {
  const articlesDir = path.join(config.data_path, 'articles');
  await fs.mkdir(articlesDir, { recursive: true });

  // Generate id if not set
  let id = article.id || slugify(article.name) || `article-${Date.now()}`;
  if (!isValidStem(id)) throw new Error(`Invalid article id: ${id}`);

  // If creating new (no id on incoming article), check for slug collisions
  if (!article.id) {
    const baseId = id;
    let suffix = 0;
    while (true) {
      const candidate = suffix === 0 ? baseId : `${baseId}-${suffix}`;
      try {
        await fs.access(path.join(articlesDir, `${candidate}.yaml`));
        suffix++;
      } catch {
        id = candidate;
        break;
      }
    }
  }

  const finalArticle: Article = { ...article, id };

  // Serialize to YAML (omit undefined/empty fields).
  // `invoice` is special: null is a meaningful value ("No Bill") and must be
  // persisted, so that it stays distinct from an absent field ("not tagged").
  const yamlData: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(finalArticle)) {
    if (v === undefined || v === '') continue;
    if (v === null && k !== 'invoice') continue;
    yamlData[k] = v;
  }
  const content = yaml.dump(yamlData, { lineWidth: -1 });
  const file = path.join(articlesDir, `${id}.yaml`);
  let before: Article | null = null;
  let beforeBroken = false;
  try {
    const old = await fs.readFile(file, 'utf-8');
    try {
      const parsed = yaml.load(old);
      if (parsed && typeof parsed === 'object') before = { id, ...(parsed as object) } as Article;
      else beforeBroken = true;
    } catch {
      beforeBroken = true;
    }
  } catch {
    // new article
  }
  await fs.writeFile(file, content, 'utf-8');
  const actions = beforeBroken
    ? [rawUpdateAction(id, finalArticle.name)]
    : describeArticleChange(before, yamlData as unknown as Article);
  await commitData(formatCommit(actions));

  return finalArticle;
}

// ── Locations master list ────────────────────────────────────────────────────

const LOCATIONS_FILE = 'locations.yaml';

export async function getLocations(): Promise<string[]> {
  return loadLocations(true);
}

async function loadLocations(commit: boolean): Promise<string[]> {
  let commitMsg = '';
  let result: string[];
  const filePath = path.join(DATA_PATH, LOCATIONS_FILE);
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    const parsed = yaml.load(content) as { locations?: string[] } | null;
    const stored: string[] = parsed?.locations ?? [];

    // Merge in any locations from existing articles (backward compat)
    const articles = await getArticles();
    const fromArticles = articles.map((a) => a.location).filter((l): l is string => !!l);
    const merged = Array.from(new Set([...stored, ...fromArticles])).sort();

    // Persist merged list back if it grew
    if (merged.length > stored.length) {
      await saveLocations(merged);
      commitMsg = formatCommit([locationsAction()]);
    }

    result = merged;
  } catch {
    // File doesn't exist yet — seed from articles
    const articles = await getArticles();
    const fromArticles = Array.from(
      new Set(articles.map((a) => a.location).filter((l): l is string => !!l))
    ).sort();
    if (fromArticles.length > 0) {
      await saveLocations(fromArticles);
      commitMsg = formatCommit([locationsAction()]);
    }
    result = fromArticles;
  }
  if (commit && commitMsg) await commitData(commitMsg);
  return result;
}

// Optional `kinds:` map in locations.yaml, e.g. { "Delhi": "city" }.
async function readKindOverrides(): Promise<Record<string, string>> {
  try {
    const content = await fs.readFile(path.join(DATA_PATH, LOCATIONS_FILE), 'utf-8');
    const parsed = yaml.load(content) as { kinds?: Record<string, unknown> } | null;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed?.kinds ?? {})) {
      if (typeof v === 'string') out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

// Kind (bank, home, worn, place) of every given location.
export async function getLocationKinds(names: string[]): Promise<Record<string, LocationKind>> {
  const overrides = await readKindOverrides();
  return Object.fromEntries(names.map((n) => [n, kindOf(n, overrides)]));
}

export async function saveLocations(locations: string[]): Promise<void> {
  const filePath = path.join(DATA_PATH, LOCATIONS_FILE);
  const kinds = await readKindOverrides();
  const doc: Record<string, unknown> = { locations };
  if (Object.keys(kinds).length > 0) doc.kinds = kinds;
  const content = yaml.dump(doc, { lineWidth: -1 });
  await fs.writeFile(filePath, content, 'utf-8');
}

export async function addLocation(location: string): Promise<string[]> {
  const current = await loadLocations(false);
  if (current.includes(location)) return current;
  const updated = [...current, location].sort();
  await saveLocations(updated);
  await commitData(formatCommit([locationsAction(location)]));
  return updated;
}

// Delete article YAML and its photo
export async function deleteArticle(id: string): Promise<void> {
  if (!isValidStem(id)) throw new Error(`Invalid article id: ${id}`);
  const articlesDir = path.join(config.data_path, 'articles');
  const before = await getArticleById(id);
  // Try both .yaml and .yml
  for (const ext of ['.yaml', '.yml']) {
    try { await fs.unlink(path.join(articlesDir, `${id}${ext}`)); } catch {}
  }
  // Delete photo if exists
  for (const ext of ['.jpg', '.jpeg', '.png']) {
    try { await fs.unlink(path.join(articlesDir, 'photos', `${id}${ext}`)); } catch {}
  }
  await commitData(
    formatCommit(describeArticleChange(before ?? ({ id, name: id } as Article), null))
  );
}
