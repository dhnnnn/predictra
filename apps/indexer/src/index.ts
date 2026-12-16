import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PredictraClient } from "@predictra/sdk";
import { STELLAR_CONFIG, type Market, type MarketStatus } from "@predictra/shared";

const POLL_MS = Number(process.env.INDEXER_POLL_MS ?? 15_000);
const DATA_DIR =
  process.env.INDEXER_DATA_DIR ??
  join(dirname(fileURLToPath(import.meta.url)), "../../data");

interface IndexerState {
  updatedAt: number;
  latestLedger: number;
  markets: Market[];
}

const TITLE_HINTS: Record<string, string> = {
  XLM: "XLM above strike by market end?",
  BTC: "BTC above strike by market end?",
  EURUSD: "EUR/USD above strike by market end?",
};

function toMarket(raw: Awaited<ReturnType<PredictraClient["getMarket"]>>): Market | null {
  if (!raw) return null;
  return {
    id: raw.id,
    title: TITLE_HINTS[raw.assetSymbol.toUpperCase()] ?? `${raw.assetSymbol} above strike?`,
    category:
      raw.assetSymbol.toUpperCase() === "EURUSD"
        ? "FX"
        : raw.assetSymbol.toUpperCase() === "BTC"
          ? "Crypto"
          : raw.assetSymbol.toUpperCase() === "XLM"
            ? "Crypto"
            : "Commodity",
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

function loadState(): IndexerState {
  const path = join(DATA_DIR, "state.json");
  if (existsSync(path)) {
    try {
      return JSON.parse(readFileSync(path, "utf8")) as IndexerState;
    } catch {
      // fall through to fresh state
    }
  }
  return { updatedAt: 0, latestLedger: 0, markets: [] };
}

function saveState(state: IndexerState) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(join(DATA_DIR, "state.json"), JSON.stringify(state, null, 2));
}

const client = new PredictraClient({
  rpcUrl: process.env.SOROBAN_RPC_URL ?? STELLAR_CONFIG.sorobanRpcUrl,
  marketContractId: process.env.MARKET_CONTRACT_ID ?? "",
});

export async function pollOnce(): Promise<IndexerState> {
  const state = loadState();

  try {
    const health = await client.getHealth();
    state.latestLedger = health.latestLedger;

    const count = await client.getMarketCount();
    const markets: Market[] = [];
    for (let id = 1; id <= count; id++) {
      const m = toMarket(await client.getMarket(id));
      if (m) markets.push(m);
    }
    state.markets = markets;
    state.updatedAt = Date.now();
    saveState(state);

    console.log(
      `[indexer] ${markets.length} market(s) @ ledger ${state.latestLedger}`,
    );
  } catch (err) {
    console.error(
      `[indexer] poll failed: ${err instanceof Error ? err.message : err}`,
    );
  }

  return state;
}

export function startPolling(): void {
  console.log(
    `[indexer] contract ${process.env.MARKET_CONTRACT_ID || "(not set)"} · poll every ${POLL_MS}ms · data dir ${DATA_DIR}`,
  );
  await_safe_poll();
  setInterval(() => void pollOnce(), POLL_MS);
}

async function await_safe_poll() {
  await pollOnce();
}

if (import.meta.main) {
  startPolling();
}
