# AGENTS.md

Guidance for AI agents (and humans) working in this repository.

## What this project is

Predictra — a Stellar testnet prediction market for hedging real-world risk.
Binary parimutuel markets settled by the median of three oracle feeds, with a
circuit breaker that pauses resolution when feeds diverge >500 bps. Plus
free-form community events settled by their creator with an evidence link.

## Repository layout

- `apps/web` — Next.js frontend. All `/api/*` calls go through a server-side
  proxy (`src/lib/server-proxy.ts`); the browser never sees Workers URLs or
  API keys. Do not add `NEXT_PUBLIC_` variables that leak service endpoints.
- `apps/api` — Cloudflare Worker (Elysia). Contract reads/writes via
  `src/services/soroban.ts`; mock oracle in `src/services/oracle-aggregator.ts`.
- `apps/indexer` — Cloudflare Worker cron that snapshots chain state into KV.
  Snapshot data can lag ~1 minute; detail routes must read live from the
  chain when freshness matters (see `apps/api/src/routes/events.ts`).
- `packages/contracts` — Soroban contract (Rust). Strikes and end times are
  immutable on-chain. Price scale is `1e7` (`packages/shared/src/config.ts`).
- `packages/sdk` — TS tx builders used by the web app.

## Conventions

- Package manager is **Bun** (`bun@1.4.5`). Use `bun run typecheck` before
  committing; it runs turbo across all workspaces.
- Git flow: commit to `dev` → push → merge to `main` → push → merge `main`
  back into `dev` → push. Deploys: web on Vercel (auto from `main`), api and
  indexer on Cloudflare Workers (`wrangler deploy` per app).
- Never run dev servers or builds locally except one-shot deploys; typecheck
  with `bun run typecheck --force`.
- Contracts are versioned by redeployment (v6 live at the time of writing).
  When redeploying, update the contract ID in `apps/web/.env.production`,
  `apps/web/.env.example`, `apps/api/src/config/env.ts`,
  `apps/api/.env.example`, `apps/indexer/src/index.ts`, and
  `apps/indexer/.env.example` — then redeploy api + indexer. Markets/events
  ids restart at 1 on a fresh contract.
- Copy wording: hedging markets are "oracle-settled", community events are
  described as settled by their creator. Keep the two trust models clearly
  labeled everywhere. Keep the "What's live, what's mocked" section of the
  README honest when the scope changes.

## Testing

- `bun run test` — workspace tests.
- `cargo test -p predictra-market` (from `packages/contracts`) — contract unit
  tests.
- On-chain smoke tests: `stellar contract invoke --id <CONTRACT> --source-account
  predictra-user --network testnet -- <fn> …` (arrays as stringified JSON).
