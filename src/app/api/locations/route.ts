import { NextResponse } from 'next/server';
import { CommitError } from '@/lib/git';
import { getLocations, addLocation } from '@/lib/data';

function failed(error: unknown) {
  console.error('Error saving locations:', error);
  if (error instanceof CommitError) {
    return NextResponse.json({ error: `Saved, but the git commit failed: ${error.message}` }, { status: 500 });
  }
  return NextResponse.json({ error: 'Failed to save locations' }, { status: 500 });
}

export async function GET() {
  try {
    const locations = await getLocations();
    return NextResponse.json({ locations });
  } catch (error) {
    return failed(error);
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  if (!location) {
    return NextResponse.json({ error: 'Location name is required.' }, { status: 400 });
  }
  try {
    const locations = await addLocation(location);
    return NextResponse.json({ locations });
  } catch (error) {
    return failed(error);
  }
}
