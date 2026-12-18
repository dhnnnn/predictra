/**
 * Market URLs use an obfuscated slug instead of the raw sequential id,
 * so `/markets/1`, `/markets/2`, … are never exposed.
 *
 * Slug = base36( id * 2654435761 mod 2^32 )  — a Knuth multiplicative hash.
 * Fully reversible via the modular inverse 244002641, no lookup table needed.
 */
const K = 2654435761;
const K_INV = 244002641; // (K * K_INV) % 2^32 === 1
const M32 = 0x1_0000_0000;

export function marketSlug(id: number): string {
  return (Math.imul(id, K) >>> 0).toString(36);
}

export function slugToMarketId(slug: string): number | null {
  // Plain numeric ids still resolve (robustness), but the UI never links them.
  if (/^\d+$/.test(slug)) {
    const n = Number(slug);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
  const h = parseInt(slug, 36);
  if (!Number.isFinite(h) || h < 0 || h >= M32) return null;
  const id = Math.imul(h, K_INV) >>> 0;
  return id > 0 ? id : null;
}

/**
 * Event market slugs are the market slug with an "e" prefix, so a price
 * market and an event market with the same numeric id never share a URL.
 */
export function eventSlug(id: number): string {
  return `e${marketSlug(id)}`;
}

export function slugToEventId(slug: string): number | null {
  if (!slug.startsWith("e")) return null;
  return slugToMarketId(slug.slice(1));
}
