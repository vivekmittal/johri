import path from 'path';
import fs from 'fs/promises';
import { Article, PriceEntry } from '@/types';
import { parseArticle, parsePricesLedger } from './parser';

const DATA_PATH = process.env.DATA_PATH || path.join(process.cwd(), 'data');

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
