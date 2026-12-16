import { PredictraClient } from "@predictra/sdk";
import { STELLAR_CONFIG, type Market } from "@predictra/shared";

const POLL_MS = Number(process.env.INDEXER_POLL_MS ?? 15_000);

const TITLE_HINTS: Record<string, string> = {
  XLM: "XLM above strike by market end?",
  BTC: "BTC above strike by market end?",
  EURUSD: "EUR/USD above strike by market end?",
};

function categoryFor(symbol: string): Market["category"] {
  switch (symbol.toUpperCase()) {
    case "EURUSD":
      return "FX";
    case "BTC":
    case "XLM":
      return "Crypto";
    default:
      return "Commodity";
  }
}

function toMarket(
  raw: Awaited<ReturnType<PredictraClient["getMarket"]>>
): Market | null {
  if (!raw) return null;
  return {
    id: raw.id,
    title:
      TITLE_HINTS[raw.assetSymbol.toUpperCase()] ??
      `${raw.assetSymbol} above strike?`,
    category: categoryFor(raw.assetSymbol),
    assetSymbol: raw.assetSymbol.toUpperCase(),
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

function makeClient(env: Record<string, string | undefined>) {
  return new PredictraClient({
    rpcUrl: env.SOROBAN_RPC_URL ?? STELLAR_CONFIG.sorobanRpcUrl,
    marketContractId:
      env.MARKET_CONTRACT_ID ??
      "CDYCTHSGWMBPWF7MVE2AMZ2OJGB2XCSFEQBDLXY2OZEXGXSBHNNVULWR",
  });
}

interface Snapshot {
  updatedAt: number;
  latestLedger: number;
  markets: Market[];
}

/** One poll pass: read all markets on-chain, return a snapshot object. */
export async function pollOnce(
  env: {
    SOROBAN_RPC_URL?: string;
    MARKET_CONTRACT_ID?: string;
  } = process.env as { SOROBAN_RPC_URL?: string; MARKET_CONTRACT_ID?: string }
): Promise<Snapshot> {
  const client = makeClient(env);
  const snapshot: Snapshot = { updatedAt: 0, latestLedger: 0, markets: [] };

  try {
    const health = await client.getHealth();
    snapshot.latestLedger = health.latestLedger;

    const count = await client.getMarketCount();
    const markets: Market[] = [];
    for (let id = 1; id <= count; id++) {
      const m = toMarket(await client.getMarket(id));
      if (m) markets.push(m);
    }
    snapshot.markets = markets;
    snapshot.updatedAt = Date.now();
    console.log(
      `[indexer] ${markets.length} market(s) @ ledger ${snapshot.latestLedger}`
    );
  } catch (err) {
    console.error(
      `[indexer] poll failed: ${err instanceof Error ? err.message : err}`
    );
  }

  return snapshot;
}

/* ------------------------- Cloudflare Workers entry ------------------------ */

interface WorkersEnv {
  STATE?: KVNamespace;
  SOROBAN_RPC_URL?: string;
  MARKET_CONTRACT_ID?: string;
}

export default {
  /** Cron trigger: poll on-chain state and persist the snapshot to KV. */
  async scheduled(
    _event: ScheduledController,
    env: WorkersEnv,
    _ctx: ExecutionContext
  ): Promise<void> {
    const snapshot = await pollOnce(env);
    if (env.STATE && snapshot.updatedAt > 0) {
      await env.STATE.put("markets:snapshot", JSON.stringify(snapshot.markets));
      await env.STATE.put(
        "markets:meta",
        JSON.stringify({
          updatedAt: snapshot.updatedAt,
          latestLedger: snapshot.latestLedger,
        })
      );
    }
  },

  /** HTTP: manual trigger + status endpoint (debugging / first backfill). */
  async fetch(
    request: Request,
    env: WorkersEnv
  ): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/status") {
      const [snapshot, meta] = await Promise.all([
        env.STATE?.get("markets:snapshot", "json"),
        env.STATE?.get("markets:meta", "json"),
      ]);
      return Response.json({ meta, markets: snapshot ?? [] });
    }
    // Any other path: run one poll pass now (protected by no auth — it is
    // a read-only RPC loop, harmless to trigger).
    const snapshot = await pollOnce(env);
    if (env.STATE && snapshot.updatedAt > 0) {
      await env.STATE.put("markets:snapshot", JSON.stringify(snapshot.markets));
      await env.STATE.put(
        "markets:meta",
        JSON.stringify({
          updatedAt: snapshot.updatedAt,
          latestLedger: snapshot.latestLedger,
        })
      );
    }
    return Response.json(snapshot);
  },
};

/* ----------------------------- Bun local mode ----------------------------- */

const isWorkers =
  typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !==
  "undefined";

if (!isWorkers && import.meta.main) {
  console.log(
    `[indexer] poll every ${POLL_MS}ms · contract ${
      process.env.MARKET_CONTRACT_ID ?? "(default deployed)"
    }`
  );
  await pollOnce();
  setInterval(() => void pollOnce(), POLL_MS);
}
