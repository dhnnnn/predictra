import { PredictraClient } from "@predictra/sdk";
import { STELLAR_CONFIG, type Market } from "@predictra/shared";

const POLL_MS = Number(process.env.INDEXER_POLL_MS ?? 15_000);

function categoryFor(symbol: string): Market["category"] {
  switch (symbol.toUpperCase()) {
    case "EURUSD":
      return "FX";
    case "BTC":
    case "XLM":
    case "ETH":
    case "SOL":
      return "Crypto";
    default:
      return "Commodity";
  }
}

export interface EventMarket {
  id: number;
  question: string;
  creator: string;
  endTime: number;
  totalYes: number;
  totalNo: number;
  status: string;
  outcome: boolean | null;
}

function toEvent(
  raw: Awaited<ReturnType<PredictraClient["getEvent"]>>
): EventMarket | null {
  if (!raw) return null;
  return {
    id: raw.id,
    question: raw.question,
    creator: raw.creator,
    endTime: raw.endTime,
    totalYes: raw.totalYes,
    totalNo: raw.totalNo,
    status: raw.status,
    outcome: raw.outcome,
  };
}

function toMarket(
  raw: Awaited<ReturnType<PredictraClient["getMarket"]>>
): Market | null {
  if (!raw) return null;
  const strike = raw.strikePrice;
  const strikeLabel =
    strike >= 1000
      ? strike.toLocaleString("en-US", { maximumFractionDigits: 0 })
      : String(strike);
  const symbol = raw.assetSymbol.toUpperCase();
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
      "CBN2CPIYH24TFRSYH4NTY345J56BVXG5EWOVZFNQOWK3H5RTZYRL5KZE",
  });
}

interface Snapshot {
  updatedAt: number;
  latestLedger: number;
  markets: Market[];
  events: EventMarket[];
}

/** One probability sample: implied YES/NO percentages at a timestamp. */
interface HistoryPoint {
  t: number;
  yes: number;
  no: number;
}

const HISTORY_BUCKET_MS = 10 * 60 * 1000;
const HISTORY_MAX_POINTS = 720; // 5 days at a 10-minute bucket

function pct(yes: number, no: number): HistoryPoint["yes"] {
  const total = yes + no;
  return total > 0 ? Math.round((yes / total) * 1000) / 10 : 50;
}

/**
 * Append a probability sample to a market's history series unless the
 * current 5-minute bucket is already recorded. Bounded array keeps KV
 * value size tiny and gives charts a consistent time axis.
 */
async function appendHistory(
  env: WorkersEnv,
  kind: "market" | "event",
  id: number,
  yes: number,
  no: number,
  now: number
): Promise<void> {
  if (!env.STATE) return;
  const bucket = Math.floor(now / HISTORY_BUCKET_MS) * HISTORY_BUCKET_MS;
  const key = `history:${kind}:${id}`;
  const existing =
    ((await env.STATE.get(key, "json")) as HistoryPoint[] | null) ?? [];
  const last = existing[existing.length - 1];
  if (last && last.t >= bucket) return;
  const yesPct = pct(yes, no);
  existing.push({ t: bucket, yes: yesPct, no: Math.round((100 - yesPct) * 10) / 10 });
  if (existing.length > HISTORY_MAX_POINTS) {
    existing.splice(0, existing.length - HISTORY_MAX_POINTS);
  }
  await env.STATE.put(key, JSON.stringify(existing));
}

/** Persist snapshots + probability history — shared by cron and HTTP paths.
 * KV free tier allows ~1,000 writes/day, so we only write when something
 * actually changed (a 1-minute cron blindly writing 16 keys would burn the
 * daily quota in under an hour). */
async function persist(env: WorkersEnv, snapshot: Snapshot): Promise<void> {
  if (!env.STATE || snapshot.updatedAt === 0) return;
  const prevMeta =
    (await env.STATE.get("markets:meta", "json")) as
      | { updatedAt: number; latestLedger: number }
      | null;
  const prevMarkets = (await env.STATE.get("markets:snapshot", "json")) as
    | Array<{ id: number; totalYes: number; totalNo: number; status: string }>
    | null;
  const prevEvents = (await env.STATE.get("events:snapshot", "json")) as
    | Array<{ id: number; totalYes: number; totalNo: number; status: string }>
    | null;

  const sig = (rows: Array<{ id: number; totalYes: number; totalNo: number; status: string }> | null) =>
    (rows ?? [])
      .map((m) => `${m.id}:${m.totalYes}:${m.totalNo}:${m.status}`)
      .sort()
      .join("|");

  const marketsChanged = sig(prevMarkets) !== sig(snapshot.markets);
  const eventsChanged = sig(prevEvents) !== sig(snapshot.events);

  const writes: Promise<void>[] = [];
  // Heartbeat: refresh meta at least every 30 minutes even when nothing
  // changed on-chain, so /status can show the indexer is alive (~48
  // writes/day, well within the KV free tier).
  const heartbeat =
    !prevMeta || snapshot.updatedAt - prevMeta.updatedAt > 30 * 60 * 1000;
  if (marketsChanged || eventsChanged || heartbeat) {
    if (marketsChanged)
      writes.push(env.STATE.put("markets:snapshot", JSON.stringify(snapshot.markets)));
    if (eventsChanged)
      writes.push(env.STATE.put("events:snapshot", JSON.stringify(snapshot.events)));
    writes.push(
      env.STATE.put(
        "markets:meta",
        JSON.stringify({
          updatedAt: snapshot.updatedAt,
          latestLedger: snapshot.latestLedger,
        })
      )
    );
  }
  if (marketsChanged) {
    for (const m of snapshot.markets)
      writes.push(appendHistory(env, "market", m.id, m.totalYes, m.totalNo, snapshot.updatedAt));
  }
  if (eventsChanged) {
    for (const e of snapshot.events)
      writes.push(appendHistory(env, "event", e.id, e.totalYes, e.totalNo, snapshot.updatedAt));
  }
  await Promise.all(writes);
}

/** One poll pass: read all markets on-chain, return a snapshot object. */
export async function pollOnce(
  env: {
    SOROBAN_RPC_URL?: string;
    MARKET_CONTRACT_ID?: string;
  } = process.env as { SOROBAN_RPC_URL?: string; MARKET_CONTRACT_ID?: string }
): Promise<Snapshot> {
  const client = makeClient(env);
  const snapshot: Snapshot = {
    updatedAt: 0,
    latestLedger: 0,
    markets: [],
    events: [],
  };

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

    const eventCount = await client.getEventCount();
    const events: EventMarket[] = [];
    for (let id = 1; id <= eventCount; id++) {
      const e = toEvent(await client.getEvent(id));
      if (e) events.push(e);
    }
    snapshot.events = events;

    snapshot.updatedAt = Date.now();
    console.log(
      `[indexer] ${markets.length} market(s), ${events.length} event(s) @ ledger ${snapshot.latestLedger}`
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
    await persist(env, snapshot);
  },

  /** HTTP: manual trigger + status endpoint (debugging / first backfill). */
  async fetch(
    request: Request,
    env: WorkersEnv
  ): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/status") {
      const [snapshot, events, meta] = await Promise.all([
        env.STATE?.get("markets:snapshot", "json"),
        env.STATE?.get("events:snapshot", "json"),
        env.STATE?.get("markets:meta", "json"),
      ]);
      return Response.json({
        meta,
        markets: snapshot ?? [],
        events: events ?? [],
      });
    }
    if (url.pathname === "/events") {
      const events = await env.STATE?.get("events:snapshot", "json");
      return Response.json({ events: events ?? [] });
    }
    if (url.pathname === "/history") {
      const kind = url.searchParams.get("kind");
      const id = Number(url.searchParams.get("id"));
      if ((kind !== "market" && kind !== "event") || !Number.isInteger(id)) {
        return Response.json({ error: "kind=market|event & numeric id required" }, { status: 400 });
      }
      const points =
        (await env.STATE?.get(`history:${kind}:${id}`, "json")) ?? [];
      return Response.json({ kind, id, points });
    }
    // Any other path: run one poll pass now (protected by no auth — it is
    // a read-only RPC loop, harmless to trigger).
    const snapshot = await pollOnce(env);
    await persist(env, snapshot);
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
