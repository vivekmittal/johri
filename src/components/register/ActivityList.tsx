import Link from 'next/link';
import { ActivityEntry, ChangeStatus, describeMove, formatDay } from '@/lib/activity';

const KIND_LABEL = { article: '', photo: 'photo ', invoice: 'invoice ' } as const;
const STATUS_COLOR: Record<ChangeStatus, string> = {
  added: 'var(--green)',
  updated: 'var(--muted)',
  removed: 'var(--danger)',
};

export default function ActivityList({
  entries,
  showAuthor,
  hidePieces,
}: {
  entries: ActivityEntry[];
  showAuthor: boolean;
  hidePieces?: boolean; // used on a single article page, where the piece is obvious
}) {
  if (entries.length === 0) {
    return (
      <p className="text-sm" style={{ color: 'var(--muted)' }}>
        No history available yet.
      </p>
    );
  }
  return (
    <ol className="relative ml-1" style={{ borderLeft: '1px solid var(--line)' }}>
      {entries.map((e) => {
        const movedIds = new Set(e.moves.map((m) => m.id));
        const others = e.changes.filter((c) => !(c.kind === 'article' && movedIds.has(c.id)));
        return (
          <li key={e.hash} className="relative pb-6 pl-5 last:pb-0">
            <span
              className="absolute -left-[4px] top-[7px] h-[7px] w-[7px] rounded-full"
              style={{ background: 'var(--line-strong)' }}
            />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                {formatDay(e.date)}
              </span>
              <span className="text-sm font-medium">{e.message}</span>
              {showAuthor && (
                <span className="font-mono text-[11px]" style={{ color: 'var(--muted)' }}>
                  {e.author}
                </span>
              )}
            </div>
            {(e.moves.length > 0 || e.notes.length > 0 || (!hidePieces && others.length > 0)) && (
              <ul className="mt-1.5 space-y-1 text-[13px]" style={{ color: 'var(--muted)' }}>
                {e.moves.map((m) => (
                  <li key={`mv-${m.id}`}>
                    <span style={{ color: 'var(--cyan)' }}>{describeMoveLink(m)}</span>
                  </li>
                ))}
                {e.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
                {!hidePieces && others.length > 0 && (
                  <li className="flex flex-wrap gap-x-3 gap-y-1">
                    {others.map((c, i) => (
                      <Link
                        key={`${c.kind}-${c.id}-${i}`}
                        href={`/articles/${c.id}`}
                        className="hover-link"
                      >
                        <span style={{ color: STATUS_COLOR[c.status] }}>{c.status}</span>{' '}
                        {KIND_LABEL[c.kind]}
                        <span style={{ color: 'var(--text)' }}>{c.name}</span>
                      </Link>
                    ))}
                  </li>
                )}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );

  function describeMoveLink(m: ActivityEntry['moves'][number]) {
    return hidePieces ? (
      describeMove(m)
    ) : (
      <Link href={`/articles/${m.id}`} className="hover-link">
        {describeMove(m)}
      </Link>
    );
  }
}
