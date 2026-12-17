/**
 * Server-side proxy to the Cloudflare Workers API.
 *
 * Security model:
 * - The Workers endpoint URL and the API key are NEVER sent to the browser.
 *   They live only in server-side env vars (no NEXT_PUBLIC_ prefix), so the
 *   client bundle cannot read them.
 * - The browser calls these Next.js route handlers; each handler injects the
 *   `X-API-Key` header before forwarding to the Workers API.
 * - `X-API-Key` is a secret set via `wrangler secret put` on the Workers side
 *   and as a Vercel Environment Variable here.
 *
 * Env vars (server-side only, set in Vercel dashboard):
 *   API_URL    — https://predictra-api.dhanidwiputra371.workers.dev
 *   API_KEY    — same value as the Workers secret API_KEY
 */

import { NextRequest, NextResponse } from "next/server";

export const API_URL_SERVER = process.env.API_URL ?? "";
export const API_KEY_SERVER = process.env.API_KEY ?? "";

export const WORKERS_HEADERS: Record<string, string> = API_KEY_SERVER
  ? { "x-api-key": API_KEY_SERVER }
  : {};

export function workersConfigured(): boolean {
  return Boolean(API_URL_SERVER);
}

/**
 * Forward an incoming NextRequest to the Workers API with auth attached.
 * Path params like :id are substituted via replaceParams.
 */
export async function proxyToWorkers(
  req: NextRequest,
  path: string,
  init?: RequestInit
): Promise<NextResponse> {
  if (!workersConfigured()) {
    return NextResponse.json(
      { error: "API proxy not configured" },
      { status: 503 }
    );
  }
  const url = `${API_URL_SERVER}${path}`;
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...WORKERS_HEADERS,
        ...(init?.headers ?? {}),
      },
      cache: "no-store",
    });
    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        "content-type": res.headers.get("content-type") ?? "application/json",
        // Cache server-side proxies briefly to absorb bursts; browsers get
        // no-store since this response already reflects a fresh upstream.
        "cache-control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Upstream unreachable" }, { status: 502 });
  }
}

export function dynamicRoute(req: NextRequest): NextResponse | null {
  // Reject anything that is not a same-origin/first-party request.
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) {
        return NextResponse.json(
          { error: "Cross-origin request rejected" },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json({ error: "Bad origin" }, { status: 400 });
    }
  }
  return null;
}

export type { NextRequest };
