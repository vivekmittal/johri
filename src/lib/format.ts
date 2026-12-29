/**
 * Formats a number as Indian Rupees using Indian number system.
 * e.g. 123456 -> ₹1,23,456
 */
export function formatINR(amount: number): string {
  const absAmount = Math.abs(Math.round(amount));
  const str = absAmount.toString();
  let result = '';

  if (str.length <= 3) {
    result = str;
  } else {
    // Last 3 digits
    result = str.slice(-3);
    const remaining = str.slice(0, -3);
    // Group remaining in pairs from right
    for (let i = remaining.length; i > 0; i -= 2) {
      const start = Math.max(0, i - 2);
      result = remaining.slice(start, i) + ',' + result;
    }
  }

  return (amount < 0 ? '-' : '') + '₹' + result;
}

/**
 * Formats a percentage with sign and 2 decimal places.
 * e.g. 12.34 -> +12.34%
 */
export function formatPct(pct: number): string {
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

/**
 * Formats XIRR (a rate like 0.15) as a percentage string.
 * e.g. 0.1523 -> +15.23%
 */
export function formatXIRR(rate: number | null): string {
  if (rate === null) return 'N/A';
  return formatPct(rate * 100);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-12-28" -> "28 Dec 2026"
export function formatDay(iso: string): string {
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso);
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

// "2026-12-28T10:00:00Z" -> "28 Dec" (this year) or "28 Dec 2025"
export function formatShortDay(iso: string, now = new Date()): string {
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(iso);
  const base = `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}`;
  return Number(m[1]) === now.getFullYear() ? base : `${base} ${m[1]}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

// The calendar day of a timestamp in this machine's time zone, as "2026-12-28".
function localDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "2026-12-28T10:00:00Z" -> "28 Dec 2026, 15:30" (viewer's time zone). Call in the browser only.
export function formatLocalDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return `${formatDay(localDay(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Like formatShortDay, but for the day in the viewer's time zone. Call in the browser only.
export function formatLocalShortDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return formatShortDay(localDay(d));
}

const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export interface DayParts {
  key: string;        // "2026-12-28"
  day: number;
  month: string;      // "Dec"
  monthLong: string;  // "December"
  year: number;
  weekday: string;
  dayNumber: number;  // whole days since 1970, for gaps between calendar days
}

// The pieces of a calendar day such as "2026-12-28". No time zone is applied.
export function calendarDayParts(ymd: string): DayParts {
  const [year, month, day] = ymd.slice(0, 10).split('-').map(Number);
  const utc = Date.UTC(year, month - 1, day);
  return {
    key: ymd.slice(0, 10),
    day,
    month: MONTHS[month - 1],
    monthLong: MONTHS_LONG[month - 1],
    year,
    weekday: WEEKDAYS[new Date(utc).getUTCDay()],
    dayNumber: utc / 86400000,
  };
}

// The day and time of a timestamp in the viewer's time zone. Call in the browser only.
export function localDayParts(iso: string): DayParts & { time: string } {
  const d = new Date(iso);
  return { ...calendarDayParts(localDay(d)), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}

// "Today", "Yesterday" or "12 days ago", by calendar day. Call in the browser only.
export function formatAge(dayNumber: number, now = new Date()): string {
  const days = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000 - dayNumber;
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 0) return `in ${-days} day${days === -1 ? '' : 's'}`;
  return `${days} days ago`;
}
