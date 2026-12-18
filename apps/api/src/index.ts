import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { healthRoutes } from "./routes/health";
import { marketRoutes } from "./routes/markets";
import { eventRoutes } from "./routes/events";
import { oracleRoutes } from "./routes/oracles";
import { portfolioRoutes } from "./routes/portfolio";
import { txRoutes } from "./routes/tx";
import { trustlineRoutes } from "./routes/trustline";
import { historyRoutes } from "./routes/history";
import { apiKeyMatches, isPublicPath, unauthorized } from "./security/api-key";
import { rateLimit } from "./security/rate-limit";

export const app = new Elysia({ aot: false })
  .use(cors({ origin: "https://predictra-market.vercel.app" }))
  .onRequest(({ request }) => {
    // Workers-only guard: in Bun local dev env.API_KEY is unset and we skip
    // auth so local testing keeps working. On Workers, fail closed. The
    // Workers fetch handler copies env vars onto process.env before
    // dispatching, so process.env.API_KEY holds the secret here.
    const onWorkers =
      typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !==
      "undefined";
    const url = new URL(request.url);
    if (isPublicPath(url.pathname) || request.method === "OPTIONS") return;
    const limited = rateLimit(request);
    if (limited) return limited;
    if (
      onWorkers &&
      !apiKeyMatches(request, process.env as { API_KEY?: string })
    ) {
      return unauthorized();
    }
  })
  .use(healthRoutes)
  .use(marketRoutes)
  .use(eventRoutes)
  .use(oracleRoutes)
  .use(portfolioRoutes)
  .use(txRoutes)
  .use(trustlineRoutes)
  .use(historyRoutes);

// Cloudflare Workers expose WebSocketPair; Bun/Node do not. Same detection
// pattern as SplitPay's API.
const isWorkers =
  typeof (globalThis as { WebSocketPair?: unknown }).WebSocketPair !==
  "undefined";

if (!isWorkers && import.meta.main) {
  app.listen(3001);
  console.log(`Predictra API running at http://localhost:3001`);
}

/**
 * Cloudflare Workers entrypoint (ES Module format): wrangler requires a
 * default export. Only exported when running on Workers so that `bun run`
 * locally keeps using app.listen() instead of auto-serving this object.
 */
export default isWorkers
  ? {
      async fetch(
        request: Request,
        env: Record<string, string | undefined> & {
          STATE?: KVNamespace;
          INDEXER?: Fetcher;
        },
      ): Promise<Response> {
        // Map Workers vars/secrets onto process.env so config/env.ts works
        // unchanged in both runtimes.
        for (const [k, v] of Object.entries(env)) {
          if (typeof v === "string" && !k.startsWith("STATE")) {
            (process.env as Record<string, string>)[k] = v;
          }
        }
        // Expose the KV binding for snapshot reads (routes/markets.ts).
        (globalThis as { __STATE_KV__?: KVNamespace }).__STATE_KV__ =
          env.STATE ?? undefined;
        // Expose the indexer service binding (routes/markets.ts snapshot).
        (globalThis as { __INDEXER__?: Fetcher }).__INDEXER__ =
          env.INDEXER ?? undefined;
        return app.fetch(request);
      },
    }
  : undefined;
