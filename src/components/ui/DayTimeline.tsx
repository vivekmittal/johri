'use client';
import { Fragment } from 'react';
import { DayParts, formatAge } from '@/lib/format';
import { useInBrowser } from '@/components/ui/LocalTime';

const LONG_GAP_DAYS = 30;
const LINE = 'relative border-l-2 border-(--line-strong) pl-3 sm:pl-5';

export interface TimelineDay { parts: DayParts; node: React.ReactNode }

// The age of a day, muted unless it is today.
export function Age({ dayNumber }: { dayNumber: number }) {
  const inBrowser = useInBrowser();
  if (!inBrowser) return null;
  const age = formatAge(dayNumber);
  return <span className="block text-xs" style={{ color: age === 'Today' ? 'var(--cyan)' : 'var(--muted)' }}>{age}</span>;
}

// Days newest first on a vertical line, with month headings and long gaps marked.
// The date sits in its own column on wide screens; on phones and when compact it heads the day.
export default function DayTimeline({ days, gapLabel, compact }: {
  days: TimelineDay[];
  gapLabel: string;    // follows "N days", for gaps over 30 days
  compact?: boolean;   // for narrow columns
}) {
  const columns = compact ? '' : 'md:grid md:grid-cols-[7rem_minmax(0,1fr)]';
  // A separator that keeps the vertical line unbroken.
  const divider = (children: React.ReactNode) => (
    <li className={columns}>
      {!compact && <span aria-hidden="true" />}
      <div className={`${LINE} pb-3`}>{children}</div>
    </li>
  );

  return (
    <ol>
      {days.map(({ parts: p, node }, i) => {
        const newer = days[i - 1]?.parts;
        const gap = newer ? newer.dayNumber - p.dayNumber : 0;
        const newMonth = !newer || newer.monthLong !== p.monthLong || newer.year !== p.year;
        return (
          <Fragment key={p.key}>
            {gap > LONG_GAP_DAYS && divider(
              <p className="rounded-lg border border-dashed border-(--line-strong) px-3 py-1.5 text-[13px]" style={{ color: 'var(--muted)' }}>
                {gap} days {gapLabel}
              </p>,
            )}
            {newMonth && divider(
              <h3 className="eyebrow">{p.monthLong} {p.year}</h3>,
            )}
            <li className={columns}>
              <div>
                <h4 className={compact ? 'mb-2' : 'mb-2 md:sticky md:top-20 md:mb-0 md:pr-4 md:text-right'}>
                  <time dateTime={p.key} className={`flex flex-wrap items-baseline gap-x-2 ${compact ? '' : 'md:block'}`}>
                    <span className="text-2xl font-semibold leading-none">{p.day}</span>
                    <span className={`text-sm font-medium ${compact ? '' : 'md:mt-1 md:block'}`}>{p.month} {p.year}</span>
                    <span className={`text-xs font-normal ${compact ? '' : 'md:block'}`} style={{ color: 'var(--muted)' }}>{p.weekday}</span>
                    <span className="font-normal"><Age dayNumber={p.dayNumber} /></span>
                  </time>
                </h4>
              </div>
              <div className={`${LINE} space-y-2 pb-6 ${compact ? '' : 'md:min-h-28'}`}>
                <span
                  aria-hidden="true"
                  className="absolute -left-[7px] top-3 h-3 w-3 rounded-full border-2"
                  style={{ borderColor: 'var(--cyan)', background: 'var(--base)' }}
                />
                {node}
              </div>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
