import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { healthRoutes } from "./routes/health";
import { marketRoutes } from "./routes/markets";
import { oracleRoutes } from "./routes/oracles";
import { portfolioRoutes } from "./routes/portfolio";
import { txRoutes } from "./routes/tx";

export const app = new Elysia({ aot: false })
  .use(cors())
  .use(healthRoutes)
  .use(marketRoutes)
  .use(oracleRoutes)
  .use(portfolioRoutes)
  .use(txRoutes);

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
        env: Record<string, string | undefined> & { STATE?: KVNamespace },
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
        return app.fetch(request);
      },
    }
  : undefined;
