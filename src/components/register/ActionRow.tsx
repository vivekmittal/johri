import Link from 'next/link';
import { ActionIcon } from '@/components/ui/Icons';
import { formatDay } from '@/lib/format';

const LABEL: Record<string, string> = {
  add: 'Added',
  delete: 'Deleted',
  bill: 'Bill',
  photo: 'Photo',
  update: 'Updated',
  prices: 'Prices',
  locations: 'Locations',
  edit: 'Edited',
};

const TONE: Record<string, string> = {
  add: 'var(--green)',
  delete: 'var(--danger)',
  bill: 'var(--amber)',
  photo: 'var(--violet)',
  update: 'var(--muted)',
  prices: 'var(--amber)',
  locations: 'var(--cyan)',
  edit: 'var(--muted)',
};

// Compact row for everything that is not a move or a tally.
export default function ActionRow({
  action, id, name, detail, date, hidePiece,
}: {
  action: string; id?: string; name?: string; detail?: string; date: string; hidePiece?: boolean;
}) {
  let detailText = detail ?? '';
  if (action === 'bill') detailText = detail === 'none' ? 'marked no bill' : detail ? `added ${detail}` : 'added';
  if (action === 'update' && detail) detailText = `changed ${detail}`;
  if (action === 'photo') detailText = 'new photo';
  if (action === 'locations') detailText = detail ? `added ${detail}` : 'list updated';
  if (action === 'prices') detailText = detail ? `new ${detail} price` : 'ledger updated';
  const title = (
    <span className="min-w-0 truncate text-sm">
      {name && !hidePiece ? <span className="font-medium" style={{ color: 'var(--text)' }}>{name}</span> : null}
      {name && !hidePiece && detailText ? ' · ' : ''}
      <span style={{ color: 'var(--muted)' }}>{detailText}</span>
    </span>
  );
  return (
    <div className="flex items-center gap-2.5 px-1 py-1.5">
      <span style={{ color: TONE[action] ?? 'var(--muted)' }}><ActionIcon action={action} size={15} /></span>
      <span className="eyebrow w-[68px] shrink-0">{LABEL[action] ?? action}</span>
      {id && !hidePiece ? <Link href={`/articles/${id}`} className="hover-link min-w-0">{title}</Link> : title}
      <span className="ml-auto shrink-0 font-mono text-[11px]" style={{ color: 'var(--muted)' }}>{formatDay(date)}</span>
    </div>
  );
}
