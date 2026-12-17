import { Elysia } from "elysia";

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

export const eventRoutes = new Elysia({ prefix: "/events" }).get("/", async () => {
  const events = await kvEvents();
  return events ?? [];
});
