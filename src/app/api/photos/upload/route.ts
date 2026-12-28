import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';
import { commitData, CommitError } from '@/lib/git';
import { assertDirectlyIn, safeStem } from '@/lib/safe-path';
import { formatCommit, photoAction } from '@/lib/commit-message';

// POST /api/photos/upload
// FormData fields:
//   photo  — Blob (the cropped image)
//   name   — string, used to derive the filename (e.g. article id or slug)
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const photo = formData.get('photo') as Blob | null;
    const rawName = formData.get('name');
    const name = safeStem(rawName) || `photo-${Date.now()}`;

    if (!photo) {
      return NextResponse.json({ error: 'No photo provided' }, { status: 400 });
    }

    const photosDir = path.join(config.data_path, 'articles', 'photos');
    await fs.mkdir(photosDir, { recursive: true });

    const filename = `${name}.jpg`;
    const buffer = Buffer.from(await photo.arrayBuffer());
    const target = path.join(photosDir, filename);
    assertDirectlyIn(photosDir, target);
    await fs.writeFile(target, buffer);
    await commitData(formatCommit([photoAction(name)]));

    return NextResponse.json({ filename });
  } catch (error) {
    console.error('Error uploading photo:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
