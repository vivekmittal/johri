'use client';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ArticleWithValue } from '@/types';
import Badge from '@/components/ui/Badge';
import { formatINR, formatPct } from '@/lib/format';

interface ArticleCardProps {
  article: ArticleWithValue;
  onEdit?: () => void;
  onDelete?: () => void;
}

const METAL_COLORS: Record<string, string> = {
  GOLD: '#C9A84C',
  SILVER: '#A8B4C8',
  PLATINUM: '#7B92B0',
  DIAMOND: '#81D4FA',
};

export default function ArticleCard({ article, onEdit, onDelete }: ArticleCardProps) {
  const router = useRouter();
  const isPositive = article.gain_loss >= 0;
  const uniqueMetals = Array.from(new Set(article.metals.map((m) => m.metal)));

  return (
    <div
      className="rounded-xl border overflow-hidden cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-lg"
      style={{
        background: 'var(--bg-card)',
        borderColor: 'var(--border)',
      }}
      onClick={() => router.push(`/articles/${article.id}`)}
    >
      {/* Photo or placeholder */}
      <div
        className="relative h-40 w-full flex items-center justify-center"
        style={{ background: 'var(--bg-secondary)' }}
      >
        {article.photo ? (
          <Image
            src={`/api/photos/${article.photo}`}
            alt={article.name}
            fill
            className="object-cover"
          />
        ) : (
          <div className="flex flex-col items-center gap-2">
            <svg
              className="w-12 h-12 opacity-20"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M12 3l2.5 5.5L21 9.5l-4.5 4.5 1 6.5L12 17.5 6.5 20.5l1-6.5L3 9.5l6.5-.5L12 3z"
              />
            </svg>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              No photo
            </span>
          </div>
        )}

        {/* Metal dots */}
        <div className="absolute top-2 right-2 flex gap-1">
          {uniqueMetals.map((metal) => (
            <div
              key={metal}
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: METAL_COLORS[metal] || '#888' }}
              title={metal}
            />
          ))}
        </div>

        {/* Edit / Delete action buttons */}
        {(onEdit || onDelete) && (
          <div className="absolute top-2 left-2 flex gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                className="w-7 h-7 rounded-md flex items-center justify-center transition-opacity hover:opacity-90"
                style={{ background: 'rgba(15,22,35,0.75)', color: 'var(--gold)' }}
                title="Edit"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="w-7 h-7 rounded-md flex items-center justify-center transition-opacity hover:opacity-90"
                style={{ background: 'rgba(15,22,35,0.75)', color: 'var(--red)' }}
                title="Delete"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-sm mb-2 truncate" style={{ color: 'var(--text-primary)' }}>
          {article.name}
        </h3>

        {/* Type badges */}
        <div className="flex flex-wrap gap-1 mb-3">
          {article.type.map((t) => (
            <Badge key={t} label={t} />
          ))}
        </div>

        {/* Invoice status */}
        {'invoice' in article && (
          <div className="flex items-center gap-1 mb-1">
            {typeof article.invoice === 'string' ? (
              <span className="text-xs px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(76,175,130,0.15)', color: 'var(--green)' }}>
                ✓ Invoice
              </span>
            ) : article.invoice === null ? (
              <span className="text-xs px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(224,82,82,0.15)', color: 'var(--red)' }}>
                No Bill
              </span>
            ) : null}
          </div>
        )}

        {/* Location */}
        {article.location && (
          <div className="flex items-center gap-1 mb-3">
            <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--text-secondary)' }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{article.location}</span>
          </div>
        )}

        {/* Value */}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs mb-0.5" style={{ color: 'var(--text-secondary)' }}>
              Current Value
            </p>
            <p className="text-lg font-bold" style={{ color: 'var(--gold)' }}>
              {formatINR(article.current_value)}
            </p>
          </div>
          <div className="text-right">
            <p
              className="text-sm font-semibold"
              style={{ color: isPositive ? 'var(--green)' : 'var(--red)' }}
            >
              {formatPct(article.gain_loss_pct)}
            </p>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              vs {formatINR(article.purchase_price)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
