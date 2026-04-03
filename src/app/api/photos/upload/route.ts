import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';

// POST /api/photos/upload
// FormData fields:
//   photo  — Blob (the cropped image)
//   name   — string, used to derive the filename (e.g. article id or slug)
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const photo = formData.get('photo') as Blob | null;
    const name = (formData.get('name') as string | null) || `photo-${Date.now()}`;

    if (!photo) {
      return NextResponse.json({ error: 'No photo provided' }, { status: 400 });
    }

    const photosDir = path.join(config.data_path, 'articles', 'photos');
    await fs.mkdir(photosDir, { recursive: true });

    const filename = `${name}.jpg`;
    const buffer = Buffer.from(await photo.arrayBuffer());
    await fs.writeFile(path.join(photosDir, filename), buffer);

    return NextResponse.json({ filename });
  } catch (error) {
    console.error('Error uploading photo:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
