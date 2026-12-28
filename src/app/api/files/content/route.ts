import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';
import yaml from 'js-yaml';
import { commitData, CommitError } from '@/lib/git';
import {
  describeArticleChange, describePricesChange, editAction, formatCommit,
  locationsAction, rawUpdateAction, CommitAction,
} from '@/lib/commit-message';
import { Article } from '@/types';

function parseYaml(text: string): Article | null {
  const v = yaml.load(text);
  return v && typeof v === 'object' ? (v as Article) : null;
}

function describeFileEdit(rel: string, oldText: string | null, newText: string): CommitAction[] {
  const norm = rel.split(path.sep).join('/');
  const m = norm.match(/^articles\/([^/]+)\.ya?ml$/);
  if (m) {
    const id = m[1];
    try {
      const before = oldText === null ? null : parseYaml(oldText);
      const after = parseYaml(newText);
      if (after) {
        return describeArticleChange(
          before ? { ...before, id: before.id || id } : null,
          { ...after, id: after.id || id }
        );
      }
    } catch {
      // fall through to raw
    }
    return [rawUpdateAction(id)];
  }
  if (norm === 'prices.ledger') return describePricesChange(oldText ?? '', newText);
  if (norm === 'locations.yaml') return [locationsAction()];
  if (norm === 'tallies.yaml') return [editAction('tallies.yaml')];
  return [editAction(norm)];
}

const DATA_PATH = config.data_path;

function resolveSafe(filePath: string): string | null {
  const resolved = path.resolve(DATA_PATH, filePath);
  if (!resolved.startsWith(path.resolve(DATA_PATH))) return null;
  return resolved;
}

// GET /api/files/content?path=articles/gold-necklace.yaml
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filePath = searchParams.get('path');
  if (!filePath) {
    return NextResponse.json({ error: 'path param required' }, { status: 400 });
  }

  const resolved = resolveSafe(filePath);
  if (!resolved) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  try {
    const content = await fs.readFile(resolved, 'utf-8');
    return NextResponse.json({ content });
  } catch {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }
}

// PUT /api/files/content?path=articles/gold-necklace.yaml
// Body: { content: string }
export async function PUT(request: Request) {
  const { searchParams } = new URL(request.url);
  const filePath = searchParams.get('path');
  if (!filePath) {
    return NextResponse.json({ error: 'path param required' }, { status: 400 });
  }

  const resolved = resolveSafe(filePath);
  if (!resolved) {
    return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
  }

  try {
    const { content } = await request.json();
    if (typeof content !== 'string') {
      return NextResponse.json({ error: 'content must be a string' }, { status: 400 });
    }
    let oldText: string | null = null;
    try {
      oldText = await fs.readFile(resolved, 'utf-8');
    } catch {
      // new file
    }
    await fs.writeFile(resolved, content, 'utf-8');
    const actions = describeFileEdit(path.relative(DATA_PATH, resolved), oldText, content);
    await commitData(formatCommit(actions));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error saving file:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Failed to save file' }, { status: 500 });
  }
}
