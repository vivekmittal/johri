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
