import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';
import { commitData, CommitError } from '@/lib/git';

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
    await fs.writeFile(resolved, content, 'utf-8');
    await commitData(`Edit ${path.relative(DATA_PATH, resolved)}`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Error saving file:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Failed to save file' }, { status: 500 });
  }
}
