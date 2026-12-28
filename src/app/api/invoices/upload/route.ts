import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs/promises';
import { config } from '@/lib/config';
import { commitData, CommitError } from '@/lib/git';
import { billAction, formatCommit } from '@/lib/commit-message';

// POST /api/invoices/upload
// FormData: invoice (Blob), name (string — article id or slug)
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('invoice') as Blob | null;
    const name = (formData.get('name') as string | null) || `invoice-${Date.now()}`;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const invoicesDir = path.join(config.data_path, 'articles', 'invoices');
    await fs.mkdir(invoicesDir, { recursive: true });

    // Detect extension from mime type
    const mime = file.type || 'application/octet-stream';
    const ext = mime === 'application/pdf' ? '.pdf'
      : mime.startsWith('image/png') ? '.png'
      : mime.startsWith('image/') ? '.jpg'
      : '.pdf';

    const filename = `${name}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(path.join(invoicesDir, filename), buffer);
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
