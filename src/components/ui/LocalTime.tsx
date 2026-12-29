'use client';
import { useSyncExternalStore } from 'react';
import { formatAge, formatLocalDateTime, formatLocalShortDay, localDayParts } from '@/lib/format';

const subscribe = () => () => {};

// False on the server and during hydration. Dates are only formatted when true,
// because the server's time zone may differ from the viewer's.
export function useInBrowser(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

// A UTC ISO timestamp shown in the viewer's time zone.
export default function LocalTime({ iso, short }: { iso: string; short?: boolean }) {
  const inBrowser = useInBrowser();
  return (
    <time dateTime={iso}>
      {inBrowser ? (short ? formatLocalShortDay(iso) : formatLocalDateTime(iso)) : '…'}
    </time>
  );
}

// A date that leads: day first, its age under it, the time last.
export function TallyDate({ iso }: { iso: string }) {
  const inBrowser = useInBrowser();
  const p = inBrowser ? localDayParts(iso) : null;
  const age = p ? formatAge(p.dayNumber) : '…';
  return (
    <time dateTime={iso} className="block leading-snug">
      <span className="block whitespace-nowrap text-sm font-medium">{p ? `${p.day} ${p.month} ${p.year}` : '…'}</span>
      <span className="block whitespace-nowrap text-xs" style={{ color: age === 'Today' ? 'var(--cyan)' : 'var(--muted)' }}>{age}</span>
      <span className="block font-mono text-[11px]" style={{ color: 'var(--muted)' }}>{p ? p.time : '…'}</span>
    </time>
  );
}
