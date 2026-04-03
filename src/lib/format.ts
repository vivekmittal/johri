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
