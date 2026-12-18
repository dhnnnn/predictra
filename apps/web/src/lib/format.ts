const NUMBER = new Intl.NumberFormat("en-US");

/**
 * Locale-pinned number formatting. Client components are also rendered on the
 * server for the first paint, so any locale-dependent formatting (the default
 * `toLocaleString()` follows the runtime locale) produces different text on
 * server and client and triggers a React hydration mismatch.
 */
export function fmtNum(n: number): string {
  return NUMBER.format(n);
}

const DEC4 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });

/** Price-style formatting pinned to en-US (see fmtNum). */
export function fmtPrice(n: number): string {
  return DEC4.format(n);
}