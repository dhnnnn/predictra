import {
  STELLAR_CONFIG,
  computeImpliedProbability,
  computeMedian,
  computeSpreadBps,
  type Market,
  type OracleConsensus,
} from "@predictra/shared";

export interface MarketWithProbability extends Market {
  probability: {
    yes: number;
    no: number;
    totalPool: number;
  };
}

/**
 * Client-side data access.
 *
 * The browser never talks to the Cloudflare Workers API directly — it calls
 * Next.js internal proxy routes under /api/* which inject the secret API key
 * server-side (see src/lib/server-proxy.ts). This keeps both the Workers
 * endpoint URL and the API key out of the client bundle.
 *
 * Every call falls back to local demo data when the proxy is unreachable, so
 * the site remains fully functional without any backend configured.
 */
const API_BASE = "/api";

/**
 * Base URL for data fetches. In the browser a relative /api path works; in
 * Server Components (Node runtime) fetch() requires an absolute URL, so we
 * build one from Vercel's VERCEL_URL (falling back to local dev).
 */
function apiBase(): string {
  if (typeof window !== "undefined") return API_BASE;
  const vercelUrl = process.env.VERCEL_URL;
  return vercelUrl
    ? `https://${vercelUrl}/api`
    : "http://localhost:3000/api";
}

export const FALLBACK_MARKETS: Market[] = [
  {
    id: 1,
    title: "XLM above $0.15 on Dec 28, 2026?",
    category: "Crypto",
    assetSymbol: "XLM",
    strikePrice: 0.15,
    endTime: 1798416000,
    disputeDeadline: 1798459200,
    totalYes: 620,
    totalNo: 380,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
  {
    id: 2,
    title: "EUR/USD above 1.10 at end of month?",
    category: "FX",
    assetSymbol: "EURUSD",
    strikePrice: 1.1,
    endTime: 1798675200,
    disputeDeadline: 1798718400,
    totalYes: 410,
    totalNo: 590,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
  {
    id: 3,
    title: "BTC above $100,000 this week?",
    category: "Crypto",
    assetSymbol: "BTC",
    strikePrice: 100000,
    endTime: 1798416000,
    disputeDeadline: 1798459200,
    totalYes: 540,
    totalNo: 460,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
  {
    id: 4,
    title: "Gold (XAU/USD) above $2,700 by Dec 30?",
    category: "Commodity",
    assetSymbol: "XAUUSD",
    strikePrice: 2700,
    endTime: 1798588800,
    disputeDeadline: 1798632000,
    totalYes: 710,
    totalNo: 290,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
];

const BASE_PRICES: Record<string, number> = {
  XLM: 0.165,
  EURUSD: 1.16,
  BTC: 102400,
  ETH: 3400,
  SOL: 160,
  XAUUSD: 4200,
};

export function buildFallbackConsensus(
  assetSymbol: string,
  multiplier = 1
): OracleConsensus {
  const base = BASE_PRICES[assetSymbol] ?? 1;
  const now = Math.floor(Date.now() / 1000);
  const readings = [
    { source: "reflector" as const, assetSymbol, price: base, timestamp: now },
    {
      source: "redstone" as const,
      assetSymbol,
      price: Number((base * 1.003).toFixed(6)),
      timestamp: now,
    },
    {
      source: "chainlink" as const,
      assetSymbol,
      price: Number((base * 0.998 * multiplier).toFixed(6)),
      timestamp: now,
    },
  ];
  const prices = readings.map((r) => r.price);
  const medianPrice = computeMedian(prices);
  const spreadBps = computeSpreadBps(prices);
  return {
    assetSymbol,
    readings,
    medianPrice,
    spreadBps,
    breakerTripped: spreadBps > STELLAR_CONFIG.defaultMaxDeviationBps,
  };
}

export function toMarketWithProb(m: Market): MarketWithProbability {
  const { yesPct, noPct } = computeImpliedProbability(m.totalYes, m.totalNo);
  return {
    ...m,
    probability: {
      yes: yesPct,
      no: noPct,
      totalPool: m.totalYes + m.totalNo,
    },
  };
}

export async function fetchMarkets(): Promise<MarketWithProbability[]> {
  if (API_BASE) {
    try {
      const res = await fetch(`${apiBase()}/markets`, { cache: "no-store" });
      if (res.ok) {
        const rows = (await res.json()) as Array<
          Market & { probability: { yesPct?: number; noPct?: number; yes?: number; no?: number; totalPool?: number } }
        >;
        return rows.map((m) => ({
          ...m,
          probability: {
            yes: m.probability.yes ?? m.probability.yesPct ?? 50,
            no: m.probability.no ?? m.probability.noPct ?? 50,
            totalPool: m.probability.totalPool ?? m.totalYes + m.totalNo,
          },
        }));
      }
    } catch {
      // Fall back to local demo markets when API is unreachable
    }
  }
  return FALLBACK_MARKETS.map(toMarketWithProb);
}

export async function fetchMarket(
  id: number
): Promise<MarketWithProbability | null> {
  if (API_BASE) {
    try {
      const res = await fetch(`${apiBase()}/markets/${id}`, { cache: "no-store" });
      if (res.ok) {
        const m = (await res.json()) as Market & {
          probability: { yesPct?: number; noPct?: number; yes?: number; no?: number; totalPool?: number };
        };
        return {
          ...m,
          probability: {
            yes: m.probability.yes ?? m.probability.yesPct ?? 50,
            no: m.probability.no ?? m.probability.noPct ?? 50,
            totalPool: m.probability.totalPool ?? m.totalYes + m.totalNo,
          },
        };
      }
    } catch {
      // Fall back to local demo market
    }
  }
  const found = FALLBACK_MARKETS.find((m) => m.id === id);
  return found ? toMarketWithProb(found) : null;
}

export interface EventMarketWithProbability {
  id: number;
  question: string;
  creator: string;
  endTime: number;
  totalYes: number;
  totalNo: number;
  status: string;
  outcome: boolean | null;
  /** Resolution criteria / evidence URL stored off-chain by the creator. */
  evidenceUrl?: string | null;
  probability: {
    yes: number;
    no: number;
    totalPool: number;
  };
}

/** Fetch a single event market by id (proxy -> indexer snapshot). */
export async function fetchEvent(
  id: number
): Promise<EventMarketWithProbability | null> {
  if (API_BASE) {
    try {
      const res = await fetch(`${apiBase()}/events/${id}`, { cache: "no-store" });
      if (res.ok) {
        const e = (await res.json()) as Omit<
          EventMarketWithProbability,
          "probability"
        >;
        const totalPool = e.totalYes + e.totalNo;
        return {
          ...e,
          probability: {
            yes: totalPool > 0 ? Math.round((e.totalYes / totalPool) * 100) : 50,
            no: totalPool > 0 ? 100 - Math.round((e.totalYes / totalPool) * 100) : 50,
            totalPool,
          },
        };
      }
    } catch {
      // fall through
    }
  }
  return null;
}

export async function fetchOracleConsensus(
  assetSymbol: string
): Promise<OracleConsensus> {
  if (API_BASE) {
    try {
      const res = await fetch(`${apiBase()}/oracles/${assetSymbol}`, {
        cache: "no-store",
      });
      if (res.ok) return res.json();
    } catch {
      // Fall back to simulated consensus
    }
  }
  return buildFallbackConsensus(assetSymbol);
}

export async function simulateOracleDeviation(
  assetSymbol: string,
  multiplier: number
): Promise<OracleConsensus> {
  if (API_BASE) {
    try {
      const res = await fetch(`${apiBase()}/oracles/simulate-deviation`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ assetSymbol, multiplier }),
      });
      if (res.ok) return res.json();
    } catch {
      // Fall back to local simulation
    }
  }
  return buildFallbackConsensus(assetSymbol, multiplier);
}
