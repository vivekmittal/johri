import { NextResponse } from 'next/server';
import { getLocations, addLocation } from '@/lib/data';

export async function GET() {
  const locations = await getLocations();
  return NextResponse.json({ locations });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  if (!location) {
    return NextResponse.json({ error: 'Location name is required.' }, { status: 400 });
  }
  const locations = await addLocation(location);
  return NextResponse.json({ locations });
}
