'use client';
import Link from 'next/link';
import Image from 'next/image';
import { Article, LocationKind } from '@/types';
import { metalSummary } from '@/lib/register';
import LocalTime from '@/components/ui/LocalTime';
import LocationChip from '@/components/ui/LocationChip';
import { PencilIcon, TrashIcon } from '@/components/ui/Icons';

export const METAL_COLOR: Record<string, string> = {
  GOLD: '#ffcc87',
  DIAMOND: '#83e5f5',
  SILVER: '#c7d0de',
  PLATINUM: '#bbabfc',
};

function accentOf(a: Article): string {
  for (const m of ['GOLD', 'PLATINUM', 'SILVER', 'DIAMOND']) {
    if (a.metals.some((x) => x.metal === m)) return METAL_COLOR[m];
  }
  return '#a0acc2';
}

function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

interface PieceCardProps {
  article: Article;
  kind?: LocationKind;
  seen?: string | null;       // ISO date of the last tally that saw it; null = never tallied; undefined = hide
  missing?: boolean;          // missing in its location's last tally
  onEdit?: () => void;
  onDelete?: () => void;
  sizes?: string;             // image sizes, to match the grid the card sits in
}

// The one way a piece is shown: Register, Articles and Locations all use this.
export default function PieceCard({ article, kind, seen, missing, onEdit, onDelete,
  sizes = '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw',
}: PieceCardProps) {
  const accent = accentOf(article);
  const bill =
    typeof article.invoice === 'string' ? { text: 'bill on file', color: 'var(--green)' }
    : article.invoice === null ? { text: 'no bill', color: 'var(--amber)' }
    : { text: 'bill not tagged', color: 'var(--muted)' };

  return (
    <div
      className="group relative overflow-hidden rounded-xl border transition-colors hover:border-(--line-strong)"
      style={{ background: 'var(--panel)', borderColor: missing ? 'var(--danger)' : 'var(--line)' }}
    >
      <Link href={`/articles/${article.id}`} className="block">
        <div className="relative aspect-[4/3] w-full overflow-hidden" style={{ background: 'var(--base)' }}>
          {article.photo ? (
            <Image
              src={`/api/photos/${article.photo}`}
              alt={article.name}
              fill
              sizes={sizes}
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center"
              style={{ background: `radial-gradient(circle at 30% 25%, ${accent}33, transparent 70%), var(--raised)` }}
              role="img"
              aria-label={`${article.name}, no photo`}
            >
              <span className="text-4xl font-semibold tracking-tight" style={{ color: accent, opacity: 0.75 }}>
                {initials(article.name)}
              </span>
            </div>
          )}
          <span
            className="absolute bottom-0 left-0 h-[3px] w-full"
            style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
            aria-hidden="true"
          />
        </div>
        <div className="space-y-2 p-4">
          <h3 className="truncate text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
            {article.name}
          </h3>
          <div>
            {article.location
              ? <LocationChip name={article.location} kind={kind} />
              : <span className="chip">no location</span>}
          </div>
          <p className="text-[13px] leading-snug" style={{ color: 'var(--muted)' }}>
            {metalSummary(article) || 'No metal details'}
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px]">
            <span style={{ color: bill.color }}>{bill.text}</span>
            {seen !== undefined && article.location && (
              <>
                <span style={{ color: 'var(--line-strong)' }} aria-hidden="true">·</span>
                {missing ? (
                  <span style={{ color: 'var(--danger)' }}>missing in last tally</span>
                ) : (
                  <span style={{ color: 'var(--muted)' }}>{seen ? <>seen <LocalTime iso={seen} short /></> : 'never tallied'}</span>
                )}
              </>
            )}
          </p>
        </div>
      </Link>

      {(onEdit || onDelete) && (
        <div className="absolute left-2 top-2 flex gap-1.5">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${article.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-md transition-opacity hover:opacity-90"
              style={{ background: 'rgba(16,21,34,0.82)', color: 'var(--cyan)' }}
            >
              <PencilIcon size={15} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete ${article.name}`}
              className="flex h-8 w-8 items-center justify-center rounded-md transition-opacity hover:opacity-90"
              style={{ background: 'rgba(16,21,34,0.82)', color: 'var(--danger)' }}
            >
              <TrashIcon size={15} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
