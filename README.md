# Predictra

**Hedge real-world risk with prediction markets on Stellar — settled by the median, not by manipulation.**

Live demo: https://predictra-market.vercel.app
On-chain proof: https://predictra-market.vercel.app/proof
Repo: https://github.com/dhnnnn/predictra

Predictra is a prediction market built for hedging, not for sports betting. Its core markets cover crypto, FX, and commodity prices, and resolve by the **median of three independent oracle feeds** (Reflector, RedStone, Chainlink). If the feeds disagree by more than 500 bps, a **circuit breaker** pauses resolution — and every stake is refundable if they never agree.

Alongside the hedging markets, anyone can create community event markets that their creator settles with an evidence link. Same parimutuel pool engine, two trust models, clearly labeled.

Built for **Stellar Hacks: Full Orbit**.

## Who it's for

- Freelancers and small businesses exposed to currency swings who need a simple hedge.
- Traders and holders who want short-term price hedges without leverage or liquidations.
- Businesses exposed to commodity price risk (gold, energy).
- Communities that want to run transparent YES/NO questions settled with public evidence.

## How it works

### Hedging markets (oracle-settled)

1. A market asks an objective question: "XLM above $0.18 by market end?", "EUR/USD above 1.17?", "Gold above $4,250?".
2. Users buy YES or NO positions with testnet USDC. Stakes share one **parimutuel pool** — the implied probability is the YES share of the pool, and winners split it proportionally. No order book, no market maker.
3. At expiry, the contract reads the three oracle feeds and settles on the **median** value — a single manipulated feed cannot decide the outcome.
4. If the feeds diverge by more than 500 bps, the **circuit breaker** trips: resolution pauses, buying is disabled, and stakes become refundable if consensus never returns.
5. Winners claim their payout on-chain. Every step is verifiable on Stellar testnet.

The market detail page has a live **Oracle Guard** panel: each feed, the median, the spread against the 500 bps limit, and breaker status. The **Simulate deviation** button shows what happens when one feed is manipulated — the breaker trips instead of settling on a bad price.

### Community events (creator-settled)

Anyone can create a free-form YES/NO event. The creator writes resolution criteria up front, then settles the market — early or at end time — by picking the winning side and attaching an evidence URL. The winning pool pays out proportionally. Community events are labeled separately from hedging markets because the trust model is different: you trust the creator and their evidence, not the oracles.

## What's live, what's mocked

Honest scope for this hackathon build:

- **Live on Stellar testnet:** the market contract (pools, positions, parimutuel settlement, refunds, claims, cancel flow), testnet USDC integration, and every transaction listed on the [Proof page](https://predictra-market.vercel.app/proof), linked to Stellar Expert.
- **Mocked:** the oracle layer. Feeds are served by the API's oracle aggregator (`ORACLE_MODE=mock`) with fixed base prices and a `simulate-deviation` endpoint used only for the circuit-breaker demo. The median-of-three and breaker logic in the market contract is real; wiring it to production Reflector/RedStone/Chainlink feeds is the next step (see Roadmap).
- **Testnet only:** settlement uses testnet USDC. Nothing here is audited. Do not use with real funds.

## On-chain proof (Stellar testnet)

| Contract | ID |
| --- | --- |
| predictra-market (v6, live) | `CBN2CPIYH24TFRSYH4NTY345J56BVXG5EWOVZFNQOWK3H5RTZYRL5KZE` |
| Testnet USDC (SAC) | `CDVVDOI6SBTDLHX7NP63A6QCZSVWRUSUSG6OXMW46KLXBN5AFKMOV2JW` |
| mock-oracle (demo feed) | `CB6AFADAWY3YUQ3ZI2KNGWNIDXPOO7H2ETE6UO5MNTV5GIUZASL7LXPF` |

The [Proof page](https://predictra-market.vercel.app/proof) lists the verified on-chain lifecycle — initialize, market creation, two-sided seeding, community event creation, creator cancel + 100% refund, and early creator settlement with payout — each hash linked to Stellar Expert testnet.

## Architecture

Monorepo (Bun workspaces + Turborepo):

```
apps/
  web       Next.js frontend (markets, Oracle Guard, portfolio, proof)
  api       Cloudflare Worker API (Elysia) — markets, oracle consensus, tx builders
  indexer   Cloudflare Worker indexer — chain events into a KV snapshot
packages/
  contracts Soroban smart contracts (Rust): predictra-market
  sdk       TypeScript SDK for the contracts (tx builders)
  shared    Shared types and config
docs/       Architecture plan, PRD, onboarding notes
```

Data flow: browser → Next.js server-side proxy → Workers API → Soroban testnet RPC. API keys and service URLs never reach the browser; all `/api/*` calls are proxied server-side.

Wallets: Freighter or Albedo on Stellar testnet.

## How to run

### Prerequisites

- [Bun](https://bun.sh) 1.4.5 (see `packageManager` in `package.json`)
- Rust + Cargo, only if you want to build/test the contracts
- A Stellar testnet wallet (Freighter or Albedo) funded from the testnet faucet, to transact in the UI

### Setup

```bash
git clone https://github.com/dhnnnn/predictra.git
cd predictra
bun install
cp .env.example .env
```

Fill in the two empty values in `.env` (public testnet IDs, no secrets):

```bash
NEXT_PUBLIC_MARKET_CONTRACT_ID=CBN2CPIYH24TFRSYH4NTY345J56BVXG5EWOVZFNQOWK3H5RTZYRL5KZE
NEXT_PUBLIC_USDC_TESTNET_ADDRESS=CDVVDOI6SBTDLHX7NP63A6QCZSVWRUSUSG6OXMW46KLXBN5AFKMOV2JW
```

The remaining variables already point at public testnet endpoints:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_STELLAR_NETWORK` | `TESTNET` |
| `NEXT_PUBLIC_SOROBAN_RPC_URL` | Soroban RPC endpoint |
| `NEXT_PUBLIC_HORIZON_URL` | Horizon endpoint |
| `NEXT_PUBLIC_MARKET_CONTRACT_ID` | Market contract ID (above) |
| `NEXT_PUBLIC_USDC_TESTNET_ADDRESS` | Testnet USDC contract ID (above) |
| `PORT` | API port (default `3001`) |
| `ORACLE_MODE` | `mock` for the demo feed |
| `ENABLE_DEMO_SIMULATION` | Enables the simulate-deviation demo button |
| `NEXT_PUBLIC_API_URL` | API base URL (default `http://localhost:3001`) |

Each app under `apps/` also ships its own `.env.example` — copy those the same way for the API/indexer contract IDs if you run them standalone.

### Run the demo

```bash
bun run dev
```

This starts the web app at http://localhost:3000 plus the API and indexer via Turborepo. Or skip local setup entirely and use the live demo: https://predictra-market.vercel.app

### Build and test

```bash
bun run build             # build all apps/packages
bun run typecheck         # typecheck all workspaces
bun run test              # run workspace tests
bun run contracts:build   # build Soroban contracts (needs Rust/Cargo)
bun run contracts:test    # run contract unit tests (10 tests)
```

## Demo walkthrough (60 seconds)

1. Open a hedging market and inspect the Oracle Guard panel: three feeds, median, spread, consensus status.
2. Buy a small YES or NO position with testnet USDC — the pool bar and implied probability move instantly.
3. Click **Simulate deviation**: one feed jumps, the circuit breaker trips, buying is disabled, resolution pauses.
4. Click **Restore consensus**: feeds agree again and resolution can proceed.
5. Create a community event with resolution criteria, then settle it from the detail page with a winner and an evidence link.
6. Open the Proof page and click through to Stellar Expert to verify the contracts and transactions.

## Roadmap

- Wire the market contract to production Reflector, RedStone, and Chainlink feeds (replace the mock aggregator).
- Weather and logistics risk markets.
- Creator bonds and a dispute window for community events.
- Mainnet deployment after audit.

## License

MIT — see [LICENSE](./LICENSE).
