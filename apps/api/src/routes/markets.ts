import { Elysia } from "elysia";
import {
  computeImpliedProbability,
  type Market,
  type MarketStatus,
} from "@predictra/shared";
import { env } from "../config/env";
import { getSorobanClient } from "../services/soroban";

/**
 * Markets that are no longer part of the public catalogue. Their on-chain
 * state is immutable, so the old ETH demo (strike $10) is hidden and the
 * hedging list now carries the live EUR/USD and Gold examples instead.
 * Ids 5 and 6 are short-lived settlement-proof markets used by the Proof
 * ledger; they end and resolve before the demo and must not clutter the list.
 * Ids 8-21 were created with a wrong price scale (strikes off by 10x/100x);
 * strikes are immutable on-chain, so they are replaced by markets 22-28.
 */
const HIDDEN_MARKET_IDS = new Set([1, 2, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);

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

function toLiveMarket(
  raw: Awaited<ReturnType<Awaited<ReturnType<typeof getSorobanClient>>["getMarket"]>>
): Market | null {
  if (!raw) return null;
  const strike = raw.strikePrice;
  const strikeLabel =
    strike >= 1000
      ? strike.toLocaleString("en-US", { maximumFractionDigits: 0 })
      : String(strike);
  const symbol = raw.assetSymbol.toUpperCase();
  const category: Market["category"] =
    symbol === "EURUSD"
      ? "FX"
      : ["BTC", "XLM", "ETH", "SOL"].includes(symbol)
        ? "Crypto"
        : "Commodity";
  const label =
    symbol === "EURUSD"
      ? "EUR/USD"
      : symbol === "XAUUSD"
        ? "Gold (XAU/USD)"
        : symbol;
  const prefix = symbol === "EURUSD" ? "" : "$";
  return {
    id: raw.id,
    title: `${label} above ${prefix}${strikeLabel} by market end?`,
    category,
    assetSymbol: symbol,
    strikePrice: raw.strikePrice,
    endTime: raw.endTime,
    disputeDeadline: raw.disputeDeadline,
    totalYes: raw.totalYes,
    totalNo: raw.totalNo,
    status: raw.status,
    outcome: raw.outcome,
    resolvedPrice: raw.resolvedPrice,
  };
}

export const marketRoutes = new Elysia({ prefix: "/markets" })
  .get("/", async () => {
    const live = await kvSnapshot();
    if (!env.marketContractId) return (live ?? SEED_MARKETS).map(withProb);

    const base = live ?? [];
    // Same staleness issue as events: the indexer snapshot refreshes on a
    // cron, so merge any market the chain already has but the snapshot does
    // not (newly created markets) directly from Soroban.
    const soroban = await getSorobanClient();
    const chainCount = await soroban.getMarketCount().catch(() => 0);
    const known = new Set(base.map((m) => m.id));
    for (let id = 1; id <= chainCount; id++) {
      if (known.has(id)) continue;
      const fromChain = toLiveMarket(await soroban.getMarket(id).catch(() => null));
      if (fromChain) base.push(fromChain);
    }
    const merged = base.length > 0 ? base : SEED_MARKETS;
    return merged
      .filter((m) => !HIDDEN_MARKET_IDS.has(m.id))
      .sort((a, b) => a.id - b.id)
      .map(withProb);
  })
  .get("/:id", async ({ params, set }) => {
    const id = Number(params.id);
    if (HIDDEN_MARKET_IDS.has(id)) {
      set.status = 404;
      return { error: "Market not found" };
    }
    const live = await kvSnapshot();
    const market = (live ?? SEED_MARKETS).find((m) => m.id === id);
    if (!market && env.marketContractId) {
      const soroban = await getSorobanClient();
      const fromChain = toLiveMarket(await soroban.getMarket(id).catch(() => null));
      if (fromChain) return withProb(fromChain);
    }
    if (!market) {
      set.status = 404;
      return { error: "Market not found" };
    }
    return withProb(market);
  });

export type { MarketStatus };
