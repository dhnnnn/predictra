# @predictra/api

Cloudflare Worker API for Predictra, built with
[Elysia](https://elysiajs.com). Deployed at
`https://predictra-api.dhanidwiputra371.workers.dev`.

## Endpoints

| Route | Purpose |
| --- | --- |
| `GET /health` | Liveness + latest ledger |
| `GET /markets` | Hedging markets (from indexer snapshot, live fallback) |
| `GET /events` · `GET /events/:id` | Community event markets |
| `GET /events/:id/position?address=` | Per-wallet stake + claimed flag (live read) |
| `GET /oracles/:asset` | Three-feed consensus: readings, median, spread bps, breaker status |
| `POST /oracles/simulate-deviation` | Demo-only feed manipulation for the circuit-breaker simulation |
| `GET /portfolio/:address` | All price + event positions for a wallet (live read) |
| `POST /tx/build-*` | Unsigned XDR builders for every contract call (signed by the user's wallet) |
| `POST /trustline` | USDC trustline setup helpers |
| `GET /history/:id` | Probability history for charts |

## Security model

- Key-authenticated via `x-api-key` (fail closed on Workers). The key never
  leaves the server: the Next.js frontend proxies every `/api/*` call
  server-side (`apps/web/src/lib/server-proxy.ts`), so the browser neither
  sees the Workers URL nor the API key.
- CORS restricted to the Predictra frontend origin.
- Per-key rate limiting (`src/security/rate-limit.ts`).

## Data freshness

Market/event listings come from the indexer KV snapshot (cron, ~1 min lag).
Routes where freshness matters — event detail, positions, portfolio — read
live from Soroban RPC with the snapshot only as fallback
(`src/routes/events.ts`).

## Run

```bash
bun install
cp .env.example .env   # MARKET_CONTRACT_ID, API_KEY, indexer binding
bun --watch src/index.ts
```

Deploy: `wrangler deploy` (see `wrangler.toml`).
