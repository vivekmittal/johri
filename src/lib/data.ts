import path from 'path';
import fs from 'fs/promises';
import yaml from 'js-yaml';
import { Article, PriceEntry } from '@/types';
import { parseArticle, parsePricesLedger } from './parser';
import { config } from './config';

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

// Generates a URL-safe id from a name
function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Write article YAML to disk. If photoBase64 is provided (data URL), save it as {id}.jpg
export async function writeArticle(article: Article, photoBase64?: string): Promise<Article> {
  const articlesDir = path.join(config.data_path, 'articles');
  await fs.mkdir(articlesDir, { recursive: true });

  // Generate id if not set
  let id = article.id || slugify(article.name);

  // If creating new (no id on incoming article), check for slug collisions
  if (!article.id) {
    const baseId = id;
    let suffix = 0;
    while (true) {
      const candidate = suffix === 0 ? baseId : `${baseId}-${suffix}`;
      try {
        await fs.access(path.join(articlesDir, `${candidate}.yaml`));
        // File exists, try next suffix
        suffix++;
      } catch {
        // File does not exist, use this id
        id = candidate;
        break;
      }
    }
  }

  const finalArticle: Article = { ...article, id };

  // Save photo
  if (photoBase64) {
    const photosDir = path.join(articlesDir, 'photos');
    await fs.mkdir(photosDir, { recursive: true });
    const base64Data = photoBase64.replace(/^data:image\/\w+;base64,/, '');
    await fs.writeFile(path.join(photosDir, `${id}.jpg`), Buffer.from(base64Data, 'base64'));
    finalArticle.photo = `${id}.jpg`;
  }

  // Serialize to YAML (omit undefined/null fields)
  const yamlData: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(finalArticle)) {
    if (v !== undefined && v !== null && v !== '') yamlData[k] = v;
  }
  const content = yaml.dump(yamlData, { lineWidth: -1 });
  await fs.writeFile(path.join(articlesDir, `${id}.yaml`), content, 'utf-8');

  return finalArticle;
}

// Delete article YAML and its photo
export async function deleteArticle(id: string): Promise<void> {
  const articlesDir = path.join(config.data_path, 'articles');
  // Try both .yaml and .yml
  for (const ext of ['.yaml', '.yml']) {
    try { await fs.unlink(path.join(articlesDir, `${id}${ext}`)); } catch {}
  }
  // Delete photo if exists
  for (const ext of ['.jpg', '.jpeg', '.png']) {
    try { await fs.unlink(path.join(articlesDir, 'photos', `${id}${ext}`)); } catch {}
  }
}
