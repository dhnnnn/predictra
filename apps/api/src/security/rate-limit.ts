/**
 * Simple in-isolate sliding-window rate limiter for the Workers API.
 *
 * Limits per remote IP per path prefix. Not distributed (isolates are
 * per-colo), but sufficient to blunt abusive scraping of the public proxy —
 * the primary protection is the API key itself, this is defense in depth.
 */

const WINDOW_MS = 60_000;
const MAX_REQUESTS = 120;

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function rateLimit(request: Request): Response | null {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const key = `${ip}:${new URL(request.url).pathname.split("/")[1] ?? ""}`;
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    // Opportunistic cleanup to keep the map bounded.
    if (buckets.size > 10_000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return null;
  }
  bucket.count++;
  if (bucket.count > MAX_REQUESTS) {
    return new Response(
      JSON.stringify({ error: "Rate limit exceeded" }),
      { status: 429, headers: { "content-type": "application/json", "retry-after": "60" } }
    );
  }
  return null;
}
