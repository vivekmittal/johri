import { NextResponse } from 'next/server';
import { getSummary } from '@/lib/summary';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    return NextResponse.json(await getSummary());
  } catch (error) {
    console.error('Error in /api/summary:', error);
    return NextResponse.json(
      { error: 'Failed to compute summary' },
      { status: 500 }
    );
  }
}
