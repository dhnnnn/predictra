/**
 * Shared API-key enforcement for the Cloudflare Workers API.
 *
 * Every route requires an `X-API-Key` header matching the worker's `API_KEY`
 * secret, except:
 *   - /health        (public liveness probe — no sensitive data)
 *   - CORS preflight (OPTIONS)
 *
 * The key is set once via: bunx wrangler secret put API_KEY
 * The only authorized consumer is the Next.js server-side proxy on Vercel,
 * which injects the header from its own API_KEY environment variable.
 * Browsers never see either value.
 */

const PUBLIC_PATHS = new Set(["/health"]);

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname);
}

export function apiKeyMatches(request: Request, env: { API_KEY?: string }): boolean {
  const expected = env.API_KEY;
  if (!expected) {
    // No key configured -> fail closed (deny all non-public traffic).
    return false;
  }
  const provided = request.headers.get("x-api-key");
  if (!provided || provided.length !== expected.length) {
    return false;
  }
  // Constant-time comparison to avoid timing side channels.
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export function unauthorized(): Response {
  return new Response(
    JSON.stringify({ error: "Unauthorized: missing or invalid API key" }),
    {
      status: 401,
      headers: { "content-type": "application/json" },
    }
  );
}
