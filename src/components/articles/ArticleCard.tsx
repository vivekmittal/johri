import Link from 'next/link';
import Image from 'next/image';
import { ArticleWithValue } from '@/types';
import Badge from '@/components/ui/Badge';
import { formatINR, formatPct } from '@/lib/format';

interface ArticleCardProps {
  article: ArticleWithValue;
}

const METAL_COLORS: Record<string, string> = {
  GOLD: '#C9A84C',
  SILVER: '#A8B4C8',
  PLATINUM: '#7B92B0',
  DIAMOND: '#81D4FA',
};

export default function ArticleCard({ article }: ArticleCardProps) {
  const isPositive = article.gain_loss >= 0;
  const uniqueMetals = Array.from(new Set(article.metals.map((m) => m.metal)));

  return (
    <Link href={`/articles/${article.id}`}>
      <div
        className="rounded-xl border overflow-hidden cursor-pointer transition-all duration-200 hover:scale-[1.02] hover:shadow-lg"
        style={{
          background: 'var(--bg-card)',
          borderColor: 'var(--border)',
        }}
      >
        {/* Photo or placeholder */}
        <div
          className="relative h-40 w-full flex items-center justify-center"
          style={{ background: 'var(--bg-secondary)' }}
        >
          {article.photo ? (
            <Image
              src={`/data/articles/photos/${article.photo}`}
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
    </Link>
  );
}
