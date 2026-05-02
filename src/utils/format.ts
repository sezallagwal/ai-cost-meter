/** Format a number as USD currency string. */
export function formatUSD(amount: number): string {
  return `$${amount.toFixed(6)}`;
}

/** Format a number with commas as thousand separators. */
export function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

/** Escape a string for CSV output. */
export function csvEscape(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
