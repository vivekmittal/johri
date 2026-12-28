import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';
import { commitData, CommitError } from '@/lib/git';
import { editAction, formatCommit } from '@/lib/commit-message';

const DATA_PATH = config.data_path;

// GET /api/files — list all editable files
export async function GET() {
  try {
    const articlesDir = path.join(DATA_PATH, 'articles');
    const ledgerPath = path.join(DATA_PATH, 'prices.ledger');

    let articleFiles: string[] = [];
    try {
      const files = await fs.readdir(articlesDir);
      articleFiles = files.filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'));
    } catch {
      // articles dir may not exist yet
    }

    let hasTallies = false;
    try {
      await fs.access(path.join(DATA_PATH, 'tallies.yaml'));
      hasTallies = true;
    } catch {
      // no tally has been saved yet
    }

    const files = [
      ...articleFiles.map((f) => ({ path: `articles/${f}`, type: 'article' as const })),
      { path: 'prices.ledger', type: 'prices' as const },
      ...(hasTallies ? [{ path: 'tallies.yaml', type: 'tallies' as const }] : []),
    ];

    return NextResponse.json(files);
  } catch (error) {
    console.error('Error listing files:', error);
    return NextResponse.json({ error: 'Failed to list files' }, { status: 500 });
  }
}

// POST /api/files — create a new article file
// Body: { filename: string } — filename relative to DATA_PATH (e.g. "articles/new-ring.yaml")
export async function POST(request: Request) {
  try {
    const { filename } = await request.json();
    if (!filename || typeof filename !== 'string') {
      return NextResponse.json({ error: 'filename is required' }, { status: 400 });
    }

    // Sanitize: only allow files inside DATA_PATH, no path traversal
    const resolved = path.resolve(DATA_PATH, filename);
    if (!resolved.startsWith(path.resolve(DATA_PATH))) {
      return NextResponse.json({ error: 'Invalid path' }, { status: 400 });
    }

    // Check it doesn't already exist
    try {
      await fs.access(resolved);
      return NextResponse.json({ error: 'File already exists' }, { status: 409 });
    } catch {
      // good, file doesn't exist
    }

    const basename = path.basename(filename, path.extname(filename));
    const template = `id: ${basename}
name: ""
type:
  - ring
purchase_date: "${new Date().toISOString().split('T')[0]}"
purchase_price: 0
location: ""
metals:
  - metal: GOLD
    karat: 22
    weight_grams: 0
notes: ""
`;

    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, template, 'utf-8');
    await commitData(formatCommit([editAction(path.relative(DATA_PATH, resolved))]));

    return NextResponse.json({ ok: true, path: filename });
  } catch (error) {
    console.error('Error creating file:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Failed to create file' }, { status: 500 });
  }
}
