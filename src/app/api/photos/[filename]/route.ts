import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';

export async function GET(_req: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename: rawFilename } = await params;
  const filename = path.basename(rawFilename); // prevent traversal
  if (!filename || filename.startsWith('.')) return new NextResponse(null, { status: 404 });
  const filePath = path.join(config.data_path, 'articles', 'photos', filename);
  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filename).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';
    return new NextResponse(data, { headers: { 'Content-Type': contentType } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
