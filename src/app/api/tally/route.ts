import { NextResponse } from 'next/server';
import { CommitError } from '@/lib/git';
import { getArticles, getLocations } from '@/lib/data';
import { addTally } from '@/lib/tally';

// POST /api/tally  { location, present: [ids], missing: [ids], note? }
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const location = typeof body?.location === 'string' ? body.location.trim() : '';
  const ids = (v: unknown): string[] | null =>
    Array.isArray(v) && v.every((x) => typeof x === 'string') ? (v as string[]) : null;
  const present = ids(body?.present);
  const missing = ids(body?.missing);
  const note = typeof body?.note === 'string' ? body.note.replace(/[\r\n]+/g, ' ').trim().slice(0, 200) : '';

  if (!location || !present || !missing) {
    return NextResponse.json({ error: 'location, present and missing are required.' }, { status: 400 });
  }
  if (present.length + missing.length === 0) {
    return NextResponse.json({ error: 'A tally needs at least one piece.' }, { status: 400 });
  }
  const all = [...present, ...missing];
  if (new Set(all).size !== all.length) {
    return NextResponse.json({ error: 'A piece cannot be listed twice.' }, { status: 400 });
  }

  try {
    const known = await getLocations();
    if (!known.includes(location)) {
      return NextResponse.json({ error: `Unknown location: ${location}` }, { status: 404 });
    }
    const here = new Set((await getArticles()).filter((a) => a.location === location).map((a) => a.id));
    const stray = all.filter((id) => !here.has(id));
    if (stray.length > 0) {
      return NextResponse.json(
        { error: `Not at ${location} (or unknown): ${stray.join(', ')}` },
        { status: 422 },
      );
    }
    const entry = await addTally({ location, present, missing, ...(note ? { note } : {}) });
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error('Error saving tally:', error);
    if (error instanceof CommitError) {
      return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
    }
    return NextResponse.json({ error: 'Failed to save tally' }, { status: 500 });
  }
}
