import { Elysia, t } from "elysia";

/**
 * Probability history for charts. The indexer records a YES/NO sample per
 * market every 5 minutes (bounded series in KV); this route proxies those
 * samples through the INDEXER service binding and falls back to the local
 * STATE binding when the binding is unavailable (local dev).
 */
async function readHistory(
  kind: "market" | "event",
  id: number
): Promise<Array<{ t: number; yes: number; no: number }>> {
  const indexer = (globalThis as { __INDEXER__?: Fetcher }).__INDEXER__;
  if (indexer) {
    try {
      const res = await indexer.fetch(
        `https://indexer/history?kind=${kind}&id=${id}`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          points?: Array<{ t: number; yes: number; no: number }>;
        };
        return Array.isArray(data.points) ? data.points : [];
      }
    } catch {
      // fall through to local KV
    }
  }
  const ns = (globalThis as { __STATE_KV__?: KVNamespace }).__STATE_KV__;
  if (!ns) return [];
  try {
    const raw = await ns.get(`history:${kind}:${id}`, "json");
    return Array.isArray(raw) ? (raw as never) : [];
  } catch {
    return [];
  }
}

export const historyRoutes = new Elysia({ prefix: "/history" }).get(
  "/:kind/:id",
  async ({ params, set }) => {
    const kind = params.kind;
    if (kind !== "market" && kind !== "event") {
      set.status = 400;
      return { error: "kind must be market or event", points: [] };
    }
    const points = await readHistory(kind, Number(params.id));
    return { kind, id: Number(params.id), points };
  },
  {
    params: t.Object({ kind: t.String(), id: t.Numeric() }),
  }
);