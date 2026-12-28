import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';
import { commitData, CommitError } from '@/lib/git';
import { assertDirectlyIn, safeStem } from '@/lib/safe-path';
import { billAction, formatCommit } from '@/lib/commit-message';

// POST /api/invoices/upload
// FormData: invoice (Blob), name (string — article id or slug)
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('invoice') as Blob | null;
    const name = safeStem(formData.get('name')) || `invoice-${Date.now()}`;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const invoicesDir = path.join(config.data_path, 'articles', 'invoices');

    // Only bills and receipts: PDF or common image types.
    const ALLOWED = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp']);
    const byMime: Record<string, string> = {
      'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
    };
    const fileName = typeof (file as File).name === 'string' ? (file as File).name : '';
    const nameExt = path.extname(fileName).toLowerCase();
    const ext = byMime[file.type] ?? (file.type ? '' : nameExt);
    if (!ALLOWED.has(ext) || (nameExt && !ALLOWED.has(nameExt))) {
      return NextResponse.json({ error: 'Only PDF, JPG, PNG or WEBP files are allowed' }, { status: 400 });
    }
    await fs.mkdir(invoicesDir, { recursive: true });

    const filename = `${name}${ext}`;
    const target = path.join(invoicesDir, filename);
    assertDirectlyIn(invoicesDir, target);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(target, buffer);
    await commitData(formatCommit([billAction(name, filename)]));

    return NextResponse.json({ filename });
  } catch (error) {
    console.error('Error uploading invoice:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
