/**
 * Server-side data access for Server Components.
 *
 * Instead of self-fetching /api/* (relative fetch fails in Node and
 * self-referencing requests are fragile), server components call the
 * Cloudflare Workers API directly — API_URL and API_KEY are server-side
 * env vars, never exposed to the browser.
 */

import {
  type Market,
  type OracleConsensus,
} from "@predictra/shared";
import { API_URL_SERVER, API_KEY_SERVER } from "@/lib/server-proxy";
import {
  toMarketWithProb,
  buildFallbackConsensus,
  type MarketWithProbability,
} from "@/lib/api";

export interface EventMarketWithProbability {
  id: number;
  question: string;
  creator: string;
  endTime: number;
  totalYes: number;
  totalNo: number;
  status: string;
  outcome: boolean | null;
  evidenceUrl?: string | null;
  probability: {
    yes: number;
    no: number;
    totalPool: number;
  };
}

const configured = Boolean(API_URL_SERVER && API_KEY_SERVER);

async function workersFetch<T>(path: string): Promise<T | null> {
  if (!configured) return null;
  try {
    const res = await fetch(`${API_URL_SERVER}${path}`, {
      headers: { "x-api-key": API_KEY_SERVER },
      cache: "no-store",
    });
    if (res.ok) return (await res.json()) as T;
  } catch {
    // fall through
  }
  return null;
}

function toMarketProb(m: Market): MarketWithProbability {
  const totalPool = m.totalYes + m.totalNo;
  const yes =
    totalPool > 0 ? Math.round((m.totalYes / totalPool) * 100) : 50;
  return {
    ...m,
    probability: { yes, no: 100 - yes, totalPool },
  };
}

export async function fetchMarketsServer(): Promise<
  MarketWithProbability[]
> {
  const rows = await workersFetch<Array<Record<string, unknown>>>("/markets");
  if (!rows) {
    // No fake fallback on the server: stale/invented markets would render
    // on live pages if the API hiccups. An empty list is honest.
    return [];
  }
  return rows.map((m) =>
    toMarketProb(m as unknown as Market)
  );
}

export async function fetchMarketServer(
  id: number
): Promise<MarketWithProbability | null> {
  const m = await workersFetch<Record<string, unknown>>(`/markets/${id}`);
  if (!m) return null;
  return toMarketProb(m as unknown as Market);
}

export async function fetchEventServer(
  id: number
): Promise<EventMarketWithProbability | null> {
  const e = await workersFetch<Record<string, unknown>>(`/events/${id}`);
  if (!e) return null;
  const totalYes = Number(e.totalYes) || 0;
  const totalNo = Number(e.totalNo) || 0;
  const totalPool = totalYes + totalNo;
  const yes = totalPool > 0 ? Math.round((totalYes / totalPool) * 100) : 50;
  return {
    id: Number(e.id),
    question: String(e.question),
    creator: String(e.creator),
    endTime: Number(e.endTime),
    totalYes,
    totalNo,
    status: String(e.status),
    outcome: (e.outcome as boolean | null) ?? null,
    evidenceUrl: typeof e.evidenceUrl === "string" ? e.evidenceUrl : null,
    probability: { yes, no: 100 - yes, totalPool },
  };
}

export async function fetchEventsServer(): Promise<
  EventMarketWithProbability[]
> {
  const rows = await workersFetch<Array<Record<string, unknown>>>("/events");
  if (!Array.isArray(rows)) return [];
  return rows.map((e) => {
    const totalYes = Number(e.totalYes) || 0;
    const totalNo = Number(e.totalNo) || 0;
    const totalPool = totalYes + totalNo;
    const yes = totalPool > 0 ? Math.round((totalYes / totalPool) * 100) : 50;
    return {
      id: Number(e.id),
      question: String(e.question),
      creator: String(e.creator),
      endTime: Number(e.endTime),
      totalYes,
      totalNo,
      status: String(e.status),
      outcome: (e.outcome as boolean | null) ?? null,
      probability: { yes, no: 100 - yes, totalPool },
    };
  });
}

export async function fetchOracleConsensusServer(
  assetSymbol: string
): Promise<OracleConsensus> {  const c = await workersFetch<OracleConsensus>(
    `/oracles/${encodeURIComponent(assetSymbol)}`
  );
  if (c) return c;
  // Minimal fallback so the page still renders without the backend.
  return buildFallbackConsensus(assetSymbol);
}
