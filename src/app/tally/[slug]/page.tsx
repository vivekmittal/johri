import Link from 'next/link';
import { notFound } from 'next/navigation';
import TallyClient from '@/components/tally/TallyClient';
import { loadPieceData } from '@/lib/pieces';
import { locationSlug } from '@/lib/locations';
import { metalSummary } from '@/lib/register';

export const dynamic = 'force-dynamic';

export default async function TallyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await loadPieceData();
  const loc = d.locations.find((l) => locationSlug(l.name) === slug);
  if (!loc) notFound();

  const pieces = d.pieces
    .filter((p) => p.location === loc.name)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => ({ id: p.id, name: p.name, photo: p.photo ?? null, summary: metalSummary(p) }));

  return (
    <div>
      <Link href="/locations" className="mb-4 inline-block text-sm" style={{ color: 'var(--muted)' }}>
        &larr; Locations
      </Link>
      <TallyClient location={loc.name} kind={loc.kind} lastTally={loc.lastTally} pieces={pieces} />
    </div>
  );
}
