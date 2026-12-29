'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { LocationKind } from '@/types';
import LocalTime from '@/components/ui/LocalTime';
import Thumb from '@/components/register/Thumb';
import LocationChip from '@/components/ui/LocationChip';
import { CheckIcon } from '@/components/ui/Icons';

interface TallyPiece { id: string; name: string; photo: string | null; summary: string }

export default function TallyClient({
  location, kind, lastTally, pieces,
}: { location: string; kind: LocationKind; lastTally: string | null; pieces: TallyPiece[] }) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [note, setNote] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ present: number; missing: TallyPiece[] } | null>(null);

  const total = pieces.length;
  const notSeen = useMemo(() => pieces.filter((p) => !seen.has(p.id)), [pieces, seen]);
  const pct = total ? (seen.size / total) * 100 : 0;

  const toggle = (id: string) =>
    setSeen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });

  async function save() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/tally', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location,
          present: pieces.filter((p) => seen.has(p.id)).map((p) => p.id),
          missing: notSeen.map((p) => p.id),
          note: note.trim(),
        }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || 'Could not save the tally.');
      }
      setDone({ present: seen.size, missing: notSeen });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  }

  const finish = () => (notSeen.length > 0 ? setConfirming(true) : save());

  if (done) {
    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-xl border p-6 text-center" style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full" style={{ background: 'var(--raised)', color: 'var(--green)' }}>
          <CheckIcon size={28} />
        </span>
        <h1 className="!text-3xl">Tally saved</h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          {location}: {done.missing.length === 0 ? `all ${done.present} present` : `${done.present} of ${done.present + done.missing.length} present`}
        </p>
        {done.missing.length > 0 && (
          <p className="text-sm" style={{ color: 'var(--danger)' }}>
            Missing: {done.missing.map((m) => m.name).join(', ')}
          </p>
        )}
        <div className="flex justify-center gap-3">
          <Link href="/" className="rounded-lg px-4 py-2 text-sm font-medium" style={{ background: 'var(--cyan)', color: 'var(--base)' }}>
            Back to dashboard
          </Link>
          <Link href="/locations" className="rounded-lg border px-4 py-2 text-sm font-medium" style={{ borderColor: 'var(--line-strong)' }}>
            Locations
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl pb-28">
      <div className="mb-5 space-y-2">
        <h1 className="!text-3xl sm:!text-4xl">Tally</h1>
        <div className="flex flex-wrap items-center gap-3">
          <LocationChip name={location} kind={kind} />
          <span className="font-mono text-[12px]" style={{ color: 'var(--muted)' }}>
            {lastTally ? <>last tally <LocalTime iso={lastTally} short /></> : 'never tallied'}
          </span>
        </div>
      </div>

      <div
        className="sticky top-16 z-30 -mx-4 mb-4 px-4 py-3 sm:mx-0 sm:rounded-xl sm:border"
        style={{ background: '#0c1320', borderColor: 'var(--line)', borderBottom: '1px solid var(--line)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-base" aria-live="polite">
            <span style={{ color: 'var(--cyan)' }}>{seen.size}</span> of {total} seen
          </p>
          {total > 0 && (
            <button
              type="button"
              onClick={() => setSeen(seen.size === total ? new Set() : new Set(pieces.map((p) => p.id)))}
              className="text-sm underline underline-offset-2"
              style={{ color: 'var(--muted)' }}
            >
              {seen.size === total ? 'Clear all' : 'Mark all seen'}
            </button>
          )}
        </div>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full" style={{ background: 'var(--base)' }}
          role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={seen.size} aria-label="Pieces seen"
        >
          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: 'var(--green)' }} />
        </div>
      </div>

      {total === 0 ? (
        <div className="rounded-xl border p-8 text-center" style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}>
          <p style={{ color: 'var(--muted)' }}>No piece is recorded at {location}, so there is nothing to count.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {pieces.map((p) => {
            const on = seen.has(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(p.id)}
                  className="flex min-h-[84px] w-full items-center gap-4 rounded-xl border p-3 text-left transition-colors"
                  style={{
                    background: on ? 'var(--raised)' : 'var(--panel)',
                    borderColor: on ? 'var(--green)' : 'var(--line)',
                  }}
                >
                  <Thumb photo={p.photo ?? undefined} name={p.name} size={64} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-medium">{p.name}</span>
                    <span className="block text-[13px]" style={{ color: 'var(--muted)' }}>{p.summary || 'No metal details'}</span>
                  </span>
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2"
                    style={{
                      borderColor: on ? 'var(--green)' : 'var(--line-strong)',
                      background: on ? 'var(--green)' : 'transparent',
                      color: 'var(--base)',
                    }}
                  >
                    {on ? <CheckIcon size={20} /> : null}
                  </span>
                  <span className="sr-only">{on ? 'seen' : 'not seen yet'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {total > 0 && (
        <div className="mt-6 space-y-3">
          <label className="block">
            <span className="eyebrow">Note (optional)</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={200}
              placeholder="Anything worth remembering from this visit"
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none"
              style={{ background: 'var(--panel)', borderColor: 'var(--line)', color: 'var(--text)' }}
            />
          </label>
          {error && <p role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>{error}</p>}
        </div>
      )}

      {total > 0 && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t px-4 py-3"
          style={{ background: '#0c1320', borderColor: 'var(--line)' }}
        >
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <p className="font-mono text-[12px]" style={{ color: 'var(--muted)' }}>
              {notSeen.length === 0 ? 'Everything seen' : `${notSeen.length} not seen`}
            </p>
            <button
              type="button"
              onClick={finish}
              disabled={saving}
              className="ml-auto min-h-[48px] rounded-xl px-6 text-base font-semibold disabled:opacity-60"
              style={{ background: 'var(--cyan)', color: 'var(--base)' }}
            >
              {saving ? 'Saving…' : 'Finish tally'}
            </button>
          </div>
        </div>
      )}

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" style={{ background: 'rgba(0,0,0,0.72)' }}>
          <div
            role="dialog" aria-modal="true" aria-labelledby="confirm-title"
            className="w-full max-w-md space-y-4 rounded-xl border p-5"
            style={{ background: 'var(--panel)', borderColor: 'var(--line)' }}
          >
            <h2 id="confirm-title">{notSeen.length} {notSeen.length === 1 ? 'piece is' : 'pieces are'} not ticked</h2>
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              They will be recorded as missing from {location}:
            </p>
            <ul className="max-h-40 list-disc space-y-1 overflow-auto pl-5 text-sm" style={{ color: 'var(--danger)' }}>
              {notSeen.map((p) => <li key={p.id}>{p.name}</li>)}
            </ul>
            <div className="flex justify-end gap-3">
              <button
                type="button" onClick={() => setConfirming(false)}
                className="min-h-[44px] rounded-lg border px-4 text-sm font-medium"
                style={{ borderColor: 'var(--line-strong)' }}
              >
                Keep counting
              </button>
              <button
                type="button" onClick={save} disabled={saving}
                className="min-h-[44px] rounded-lg px-4 text-sm font-semibold disabled:opacity-60"
                style={{ background: 'var(--danger)', color: 'var(--base)' }}
              >
                {saving ? 'Saving…' : 'Save as missing'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
