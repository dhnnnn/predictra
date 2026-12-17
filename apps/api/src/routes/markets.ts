import { Elysia } from "elysia";
import {
  computeImpliedProbability,
  type Market,
  type MarketStatus,
} from "@predictra/shared";
import { env } from "../config/env";

const SEED_MARKETS: Market[] = [
  {
    id: 1,
    title: "XLM above $0.15 on Dec 28, 2026?",
    category: "Crypto",
    assetSymbol: "XLM",
    strikePrice: 0.15,
    endTime: 1798416000,
    disputeDeadline: 1798459200,
    totalYes: 5000,
    totalNo: 3000,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
];

/**
 * Read the market snapshot from the indexer via the service binding (the
 * indexer owns the KV namespace; the API reads it through INDEXER.fetch).
 * Falls back to the local STATE binding, then null.
 */
async function kvSnapshot(): Promise<Market[] | null> {
  const indexer = (globalThis as { __INDEXER__?: Fetcher }).__INDEXER__;
  if (indexer) {
    try {
      const res = await indexer.fetch("https://indexer/status");
      if (res.ok) {
        const data = (await res.json()) as { markets?: Market[] };
        if (Array.isArray(data.markets) && data.markets.length > 0) {
          return data.markets;
        }
      }
    } catch {
      // fall through to STATE KV
    }
  }
  const ns = (globalThis as { __STATE_KV__?: KVNamespace }).__STATE_KV__;
  if (!ns) return null;
  try {
    const raw = await ns.get("markets:snapshot", "json");
    return Array.isArray(raw) && raw.length > 0 ? (raw as Market[]) : null;
  } catch {
    return null;
  }
}

function withProb(m: Market) {
  return { ...m, probability: computeImpliedProbability(m.totalYes, m.totalNo) };
}

export const marketRoutes = new Elysia({ prefix: "/markets" })
  .get("/", async () => {
    const live = await kvSnapshot();
    if (live && env.marketContractId) return live.map(withProb);
    return SEED_MARKETS.map(withProb);
  })
  .get("/:id", async ({ params, set }) => {
    const id = Number(params.id);
    const live = await kvSnapshot();
    const market = (live ?? SEED_MARKETS).find((m) => m.id === id);
    if (!market) {
      set.status = 404;
      return { error: "Market not found" };
    }
    return withProb(market);
  });

export type { MarketStatus };
