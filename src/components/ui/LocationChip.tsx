import { LocationKind } from '@/types';
import { KIND_COLOR, KIND_LABEL } from '@/lib/locations';
import { LocationIcon } from './Icons';

// A place, with the icon of its kind. Text is always there, so colour is never the only cue.
export default function LocationChip({
  name, kind, muted,
}: { name: string; kind?: LocationKind; muted?: boolean }) {
  const k = kind ?? 'place';
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-md border px-2 py-0.5 text-[13px]"
      style={{ borderColor: 'var(--line)', background: 'var(--raised)', color: muted ? 'var(--muted)' : 'var(--text)' }}
      title={`${name} (${KIND_LABEL[k]})`}
    >
      <span style={{ color: muted ? 'var(--muted)' : KIND_COLOR[k] }}><LocationIcon kind={k} size={14} /></span>
      <span className="truncate">{name}</span>
    </span>
  );
}
