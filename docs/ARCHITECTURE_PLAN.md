# Predictra — Architecture & Execution Plan

> Full technical architecture for the monorepo, Soroban smart contracts, ElysiaJS API, and Next.js frontend.
> Aligned with `docs/onboarding.md` and `docs/PRD.md` (Stellar Hacks: Full Orbit, target submission Dec 28, 2026).

---

## 1. Monorepo Structure (`bun` workspaces + `turbo`)

```
predictra/
├── apps/
│   ├── web/                  # Next.js 15 (App Router) → Vercel
│   ├── api/                  # ElysiaJS (Bun) → Cloudflare Workers / Docker
│   └── indexer/              # Oracle poller + Soroban event sync → CF Cron / Worker
├── packages/
│   ├── contracts/            # Soroban (Rust, soroban-sdk 30.0.0) → Stellar Testnet
│   │   ├── market/           # Core PredictraMarket contract
│   │   └── mock-oracle/      # Demo/testnet MockOracle contract
│   ├── shared/               # Chain config, contract IDs, TS types, oracle math
│   └── sdk/                  # Client wrapper (@stellar/stellar-sdk)
├── turbo.json
├── package.json
├── docker-compose.yml
├── Dockerfile
├── README.md
└── AGENTS.md                 # One-command run instructions for judges
```

---

## 2. Smart Contract (`packages/contracts` — Soroban Rust)

**Target:** `soroban-sdk = "30.0.0"`, Protocol 30 "Bell", Stellar Testnet, settlement token Testnet USDC (SAC / Stellar Asset Contract).

### State & Storage (`DataKey`)

- `Admin` -> `Address`
- `Token` -> `Address` (USDC Testnet SAC)
- `OracleConfig` -> `{ max_deviation_bps: u32, dispute_window: u64 }`
- `MarketCount` -> `u64`
- `Market(u64)` -> struct `Market`:
  - `id: u64`
  - `asset_symbol: Symbol` (e.g., `XLM`, `BTC`, `EURUSD`)
  - `strike_price: i128` (scaled `1e7`)
  - `end_time: u64`
  - `dispute_deadline: u64`
  - `total_yes: i128`
  - `total_no: i128`
  - `status: MarketStatus` (`Open | Disputed | Resolved | Refunded`)
  - `outcome: Option<bool>` (`Some(true)` = YES, `Some(false)` = NO)
  - `resolved_price: Option<i128>`
- `Position(u64, Address)` -> `{ yes_amount: i128, no_amount: i128, claimed: bool }`

### Core Functions

1. `initialize(env, admin, token_id, max_deviation_bps, dispute_window)`
2. `create_market(env, creator, asset_symbol, strike_price, end_time) -> u64`
   - Validates `end_time > ledger.timestamp()`.
3. `buy_position(env, buyer, market_id, is_yes, amount)`
   - `buyer.require_auth()`, checks `status == Open` and `now < end_time`.
   - Transfers USDC from `buyer` to contract via `token::Client`.
   - Updates `total_yes` / `total_no` and `Position`.
4. `resolve(env, caller, market_id, prices: Vec<i128>)`
   - Checks `now >= end_time` and `status == Open | Disputed`.
   - Computes **median** from 2–3 oracle readings.
   - **Circuit Breaker:** computes spread `(max - min) * 10_000 / median`.
     - If `> max_deviation_bps` (e.g., `500` bps = 5%): sets `status = Disputed`, emits `market_disputed`, postpones resolution.
     - If `<= max_deviation_bps`: sets `status = Resolved`, `outcome = median >= strike_price`, `resolved_price = median`, emits `market_resolved`.
5. `claim(env, claimer, market_id) -> i128`
   - Checks `status == Resolved` and `!claimed`.
   - Computes parimutuel payout: `(user_winning_stake * (total_yes + total_no)) / total_winning_pool`.
   - Transfers USDC to `claimer`.
6. `refund(env, user, market_id) -> i128`
   - Available when `status == Disputed` and `now > dispute_deadline`.
   - Refunds `yes_amount + no_amount` to `user`.

### Demo Helper (`packages/contracts/mock-oracle`)

- Standalone `MockOracle` contract with `set_price(asset, price)` and `get_price(asset)` so the 60-second judge demo can simulate one oracle deviating sharply -> circuit breaker trips -> consensus restores -> market resolves.

---

## 3. API Architecture (`apps/api` — ElysiaJS + Bun)

**Role:** Non-custodial (all funds and payouts remain on-chain in Soroban). The API serves as a **fast read-layer, oracle aggregator, transaction builder helper, and event cache**.

### Folder Structure

```
apps/api/src/
├── index.ts                  # Elysia app + CORS + CF Worker export
├── config/env.ts             # RPC URL, Contract IDs, Oracle mode (live|mock)
├── routes/
│   ├── health.ts             # GET /health (Soroban RPC + oracle status)
│   ├── markets.ts            # GET /markets, GET /markets/:id
│   ├── oracles.ts            # GET /oracles/:asset, POST /oracles/simulate-deviation
│   ├── portfolio.ts          # GET /portfolio/:address
│   └── tx.ts                 # POST /tx/build-buy, POST /tx/build-resolve (unsigned XDR)
└── services/
    ├── soroban.ts            # Query Soroban RPC (simulateTransaction / getEvents)
    ├── oracle-aggregator.ts  # Fetch Reflector, RedStone, Chainlink + median & spread
    └── cache.ts              # In-memory / KV cache
```

### Core Endpoints

- `GET /health` -> Soroban RPC connectivity & oracle feed status.
- `GET /markets` -> market list + implied probability (`total_yes / total_pool * 100`) + status.
- `GET /markets/:id` -> market details, pool breakdown, circuit breaker status.
- `GET /oracles/:asset` -> readings from `reflector`, `redstone`, `chainlink`, `medianPrice`, `spreadBps`, and `breakerTripped`.
- `POST /oracles/simulate-deviation` -> demo mode only (`ENABLE_DEMO_SIMULATION=true`), injects deviation into one oracle for the 60-second demo.
- `GET /portfolio/:address` -> aggregated `Position` per market + Stellar Expert Testnet links.

---

## 4. Frontend Architecture (`apps/web` — Next.js App Router)

**Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, `@stellar/stellar-sdk`, `@stellar/freighter-api`, TanStack Query.

### Pages & Components

```
apps/web/src/
├── app/
│   ├── layout.tsx            # Navbar (Wallet connect + Testnet badge + Faucet link)
│   ├── page.tsx              # Market List + Category filter (Crypto, FX, Commodity)
│   ├── markets/[id]/page.tsx # Market detail, Buy YES/NO, Oracle Guard panel, Resolve/Claim/Refund
│   └── portfolio/page.tsx    # Active positions, Claim/Refund actions, tx history + Explorer links
├── components/
│   ├── WalletButton.tsx      # Connect Freighter + display Testnet USDC balance
│   ├── MarketCard.tsx        # Title, probability bar (YES% vs NO%), TVL, countdown
│   ├── TradeBox.tsx          # USDC amount input, parimutuel payout estimate, submit Soroban tx
│   ├── OracleGuardPanel.tsx  # 3-oracle table (Reflector/RedStone/Chainlink), median, spread, breaker status
│   └── DemoControls.tsx      # Oracle deviation toggle (demo/testnet mode only)
└── lib/
    ├── stellar.ts            # Sign & submit XDR via Freighter, poll tx confirmation
    └── api.ts                # Typed fetch client for apps/api
```

---

## 5. Shared Packages (`shared` & `sdk`)

- `packages/shared`:
  - `STELLAR_CONFIG` (`networkPassphrase`, `sorobanRpcUrl`, `horizonUrl`, `explorerTxUrl`, `priceScale`, `defaultMaxDeviationBps`).
  - Types: `Market`, `MarketStatus`, `MarketCategory`, `OracleReading`, `OracleConsensus`, `Position`.
  - Pure helpers: `computeMedian`, `computeSpreadBps`, `computeImpliedProbability`.
- `packages/sdk`:
  - `PredictraClient`: wraps `@stellar/stellar-sdk` for `getHealth()`, market queries, and building unsigned Soroban transactions.

---

## 6. Phased Execution Roadmap

1. **Phase 1 (Dec 15–16) — Scaffold & Pipeline:** Root workspaces (`bun` + `turbo`), `packages/shared`, `packages/sdk`, `packages/contracts`, `apps/api`, `apps/web`, `apps/indexer`.
2. **Phase 2 (Dec 17–20) — Core Smart Contract (Critical Gate):** Implement `initialize`, `create_market`, `buy_position`, `resolve` (median + circuit breaker), `claim`, `refund`, unit tests, and deploy to Stellar Testnet.
3. **Phase 3 (Dec 21–24) — API, SDK & Frontend E2E (Feature Freeze Dec 24):** Complete `packages/sdk`, `apps/api`, and Next.js UI; verify 60-second demo flow end-to-end on Testnet.
4. **Phase 4 (Dec 25–28) — Polish & Submission:** `docker-compose.yml`, `AGENTS.md`, `README.md`, clean-clone verification, and DoraHacks submission before Dec 28, 2026.
