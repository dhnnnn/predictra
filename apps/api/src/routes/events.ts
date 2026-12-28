import { Elysia, t } from "elysia";
import { getSorobanClient } from "../services/soroban";
/**
 * Event markets (Polymarket-style free-form questions) come straight from
 * the indexer snapshot KV — same pattern as marketRoutes but for events.
 */
async function kvEvents(): Promise<
  Array<{
    id: number;
    question: string;
    creator: string;
    endTime: number;
    totalYes: number;
    totalNo: number;
    status: string;
    outcome: boolean | null;
  }> | null
> {
  const indexer = (globalThis as { __INDEXER__?: Fetcher }).__INDEXER__;
  if (indexer) {
    try {
      const res = await indexer.fetch("https://indexer/events");
      if (res.ok) {
        const data = (await res.json()) as { events?: unknown[] };
        if (Array.isArray(data.events) && data.events.length > 0) {
          return data.events as never;
        }
      }
    } catch {
      // fall through
    }
  }
  const ns = (globalThis as { __STATE_KV__?: KVNamespace }).__STATE_KV__;
  if (!ns) return null;
  try {
    const raw = await ns.get("events:snapshot", "json");
    return Array.isArray(raw) && raw.length > 0 ? (raw as never) : null;
  } catch {
    return null;
  }
}

export const eventRoutes = new Elysia({ prefix: "/events" })
  .get("/", async () => {
    const snapshot = (await kvEvents()) ?? [];

    // The indexer snapshot is refreshed by a cron every minute, so a market
    // created seconds ago can be missing. Merge anything the chain already
    // has (ids above the snapshot) straight from Soroban so the UI never
    // hides a freshly created market.
    const soroban = await getSorobanClient();
    const chainCount = await soroban.getEventCount().catch(() => 0);
    const known = new Set(snapshot.map((e) => e.id));
    if (chainCount > known.size) {
      for (let id = 1; id <= chainCount; id++) {
        if (known.has(id)) continue;
        const live = await soroban.getEvent(id).catch(() => null);
        if (!live) continue;
        snapshot.push({
          id: live.id,
          question: live.question,
          creator: live.creator,
          endTime: live.endTime,
          totalYes: live.totalYes,
          totalNo: live.totalNo,
          status: String(live.status),
          outcome: live.outcome,
        });
      }
    }
    return snapshot.sort((a, b) => a.id - b.id);
  })
  .get(
    "/:id/position",
    async ({ params, query, set }) => {
      const address = query.address;
      if (!address || !/^G[A-Z2-7]{55}$/.test(address)) {
        set.status = 400;
        return { error: "Invalid address" };
      }
      const sorobanClient = await getSorobanClient();
      const position = await sorobanClient
        .getEventPosition(Number(params.id), address)
        .catch(() => null);
      if (!position) {
        return { yesAmount: 0, noAmount: 0, claimed: false };
      }
      return position;
    },
    {
      query: t.Object({ address: t.String() }),
      params: t.Object({ id: t.Numeric() }),
    }
  )
  .get(
    "/:id",
    async ({ params, set }) => {
      const id = Number(params.id);
      // Always read the detail view live from the chain first — the indexer
      // snapshot can lag a full cron tick, which made just-closed events
      // flash back to "Open" (buy form / close button reappearing) in the UI.
      const soroban = await getSorobanClient();
      const live = await soroban.getEvent(id).catch(() => null);
      let found: {
        id: number;
        question: string;
        creator: string;
        endTime: number;
        totalYes: number;
        totalNo: number;
        status: string;
        outcome: boolean | null;
      } | null = null;
      if (live) {
        found = {
          id: live.id,
          question: live.question,
          creator: live.creator,
          endTime: live.endTime,
          totalYes: live.totalYes,
          totalNo: live.totalNo,
          status: String(live.status),
          outcome: live.outcome,
        };
      } else {
        const events = await kvEvents();
        found = (events ?? []).find((e) => e.id === id) ?? null;
      }
      if (!found) {
        set.status = 404;
        return { error: "Event market not found" };
      }
      const ns = (globalThis as { __STATE_KV__?: KVNamespace }).__STATE_KV__;
      let evidenceUrl: string | null = null;
      if (ns) {
        try {
          evidenceUrl = await ns.get(`events:${params.id}:resolve-note`);
        } catch {
          // ignore
        }
      }
      return { ...found, evidenceUrl };
    },
    {
      params: t.Object({ id: t.Numeric() }),
    }
  )
  .post(
    "/:id/resolve-note",
    async ({ params, body, set }) => {
      // Called by the creator's browser right after resolve_event succeeds
      // on-chain; stores the evidence URL with the event snapshot.
      const events = await kvEvents();
      const found = (events ?? []).find((e) => e.id === Number(params.id));
      if (!found) {
        set.status = 404;
        return { error: "Event market not found" };
      }
      const url = (body as { evidenceUrl?: string }).evidenceUrl ?? "";
      if (!/^https?:\/\/[^\s]+$/.test(url) || url.length > 500) {
        set.status = 400;
        return { error: "Invalid evidenceUrl" };
      }
      const ns = (globalThis as { __STATE_KV__?: KVNamespace }).__STATE_KV__;
      if (!ns) {
        set.status = 503;
        return { error: "KV not configured" };
      }
      await ns.put(`events:${params.id}:resolve-note`, url);
      return { ok: true, eventId: Number(params.id), evidenceUrl: url };
    },
    {
      params: t.Object({ id: t.Numeric() }),
      body: t.Object({ evidenceUrl: t.String() }),
    }
  );


