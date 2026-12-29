import Link from 'next/link';
import { ActivityTally } from '@/lib/activity';
import { VaultIcon } from '@/components/ui/Icons';

export default function TallyRow({ tally }: { tally: ActivityTally }) {
  const all = tally.missing.length === 0;
  return (
    <div
      className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border px-3 py-2.5"
      style={{ background: 'var(--panel)', borderColor: all ? 'var(--line)' : 'var(--danger)' }}
    >
      <span style={{ color: 'var(--cyan)' }}><VaultIcon size={18} /></span>
      <span className="text-sm font-medium">Tally at {tally.location}</span>
      <span className="font-mono text-[12px]" style={{ color: all ? 'var(--green)' : 'var(--text)' }}>
        {all ? `all ${tally.total} present` : `${tally.present} of ${tally.total} present`}
      </span>
      {tally.missing.length > 0 && (
        <span className="flex flex-wrap items-center gap-x-2 text-[13px]" style={{ color: 'var(--danger)' }}>
          <span>Missing:</span>
          {tally.missing.map((m) => (
            <Link key={m.id} href={`/articles/${m.id}`} className="underline underline-offset-2">{m.name}</Link>
          ))}
        </span>
      )}
      <Link href="/tallies?view=visit" className="hover-link ml-auto text-[12px] underline underline-offset-2" style={{ color: 'var(--muted)' }}>
        All tallies
      </Link>
      {tally.note && (
        <span className="basis-full text-[13px]" style={{ color: 'var(--muted)' }}>{tally.note}</span>
      )}
    </div>
  );
}
