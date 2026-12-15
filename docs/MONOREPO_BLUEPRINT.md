# Predictra — Monorepo Blueprint

> Target layout for the Predictra monorepo. Aligned with `docs/onboarding.md` and `docs/PRD.md` (Stellar Hacks: Full Orbit, target submission Dec 28, 2026).
> All folders map to free hosting tiers or on-chain Stellar Testnet.

## Structure

```
predictra/
├── apps/
│   ├── web/            # Next.js 15 (App Router) + Freighter + Stellar SDK → Vercel (root dir: apps/web)
│   ├── api/            # ElysiaJS (Bun): read-layer, oracle aggregator, tx builder → CF Workers
│   └── indexer/        # Event listener + oracle poller (Reflector/RedStone/Chainlink)
│                       #   + circuit breaker monitor → CF scheduled worker (cron) or Fly.io
│
├── packages/
│   ├── contracts/      # Soroban (Rust), Soroban Rust SDK 30.0.0, Protocol 30 "Bell"
│   │   ├── market/     # predictra_market: create_market, buy_position, resolve, claim, refund
│   │   └── mock-oracle/# Demo/testnet mock oracle contract
│   ├── shared/         # Chain constants (Stellar Testnet), shared TS types,
│   │                   #   oracle config & circuit breaker thresholds (used by web, api, indexer)
│   └── sdk/            # Public client SDK (wrapper around @stellar/stellar-sdk)
│
├── turbo.json          # Turborepo pipelines (build/typecheck/test/dev)
├── package.json        # Bun workspaces
├── Dockerfile          # Submission Docker image
├── docker-compose.yml  # One-command local run (web + api + indexer)
├── AGENTS.md           # One-command "How to run" instructions for judges
└── docs/               # Project documentation (PRD.md, onboarding.md, ARCHITECTURE_PLAN.md, blueprint)
```

## Deployment Map (All Free Tiers)

| Folder | Platform | Notes |
|---|---|---|
| `apps/web` | Vercel (or static hosting) | Set Root Directory = `apps/web`; auto-deploy on push; live demo URL for submission |
| `apps/api` | Cloudflare Workers | ElysiaJS Workers-compatible; market read-layer, oracle aggregator & tx builder |
| `apps/indexer` | CF scheduled worker (cron) or Fly.io | Poll oracle prices + market events every 1–5 min; fallback: run locally via `docker-compose` |
| `packages/contracts` | — (on-chain) | Deploy to Stellar Testnet via Stellar CLI 30.0.1 / Scaffold Stellar; submit Contract ID + tx hash |
| `packages/shared`, `sdk` | — | Bundled into apps; source in repo only |
| Root Docker | Docker Hub (free public repo) | Fallback "packaged Docker image" submission requirement |

## Key Configs

- `Cargo.toml` in `packages/contracts/` (Soroban Rust SDK 30.0.0, workspace members `market` and `mock-oracle`)
- `wrangler.toml` in `apps/api/` and `apps/indexer/` (Workers + cron triggers)
- `vercel.json` (optional) in `apps/web/`
- Stellar Testnet chain constants, contract IDs, and oracle thresholds in `packages/shared/`
- **Mock oracle mode** documented honestly in `README.md` if testnet oracle feeds are limited (see `onboarding.md` §11)

## Core Contract Functions (`packages/contracts/market`)

| Function | Description |
|---|---|
| `initialize` | Set admin, settlement token (USDC SAC), `max_deviation_bps`, `dispute_window` |
| `create_market` | Create a market with asset symbol, strike price, and end time |
| `buy_position` | Buy a YES/NO position using Testnet USDC (parimutuel pool) |
| `resolve` | Read 2–3 oracle prices -> compute median -> check circuit breaker |
| `claim` | Winner claims proportional parimutuel payout |
| `refund` | Refund all stakes if dispute fails to reach consensus before deadline |

## Daily Build Workflow

1. **Dec 15–16:** Scaffold monorepo, verify pipeline (`turbo run typecheck`, `cargo test`), deploy skeleton to Testnet.
2. **Dec 17–20:** Implement core contracts + unit tests. **Gate: core contracts must run on Testnet by Dec 20, otherwise cut scope.**
3. **Dec 21–24:** Implement `apps/api`, `packages/sdk`, `apps/web`, and end-to-end demo flow. Feature freeze Dec 24.
4. **Dec 25–26:** Polish UI, `README.md`, `AGENTS.md`, clean clone test.
5. **Dec 27–28:** Record demo video and submit on DoraHacks (full checklist in `onboarding.md` §13).

## Definition of Done per Package

- `contracts`: `cargo test` passes + deployed to Testnet with recorded Contract ID.
- `web`: 60-second judge demo flow (`onboarding.md` §9) runs smoothly without manual setup.
- `api` / `indexer`: oracle readings display in UI panel + circuit breaker trips on simulated deviation.
- `sdk`: `buy` / `resolve` / `claim` flow works cleanly end-to-end.
