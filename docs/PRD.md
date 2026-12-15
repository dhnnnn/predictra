# Predictra — Product Requirements Document (PRD)

> **Hedge real-world risk with prediction markets on Stellar — settled by the median, not by manipulation.**

- **Product:** Predictra
- **Target Event:** Stellar Hacks: Full Orbit (DoraHacks)
- **Internal Submission Target:** December 28, 2026
- **Official Deadline:** December 30, 2026 at 03:00 WIB (December 29, 2026 per rules text)
- **Network:** Stellar Testnet (Protocol 30 "Bell", Soroban Rust SDK 30.0.0)

---

## 1. Problem Statement

1. **Lack of hedging prediction markets on Stellar:** Prediction markets reached ~$147.7B in global volume in November 2026 (dominated by Kalshi and Polymarket), yet Stellar lacks a native prediction market.
2. **Existing markets focus on sports and politics:** Small businesses, freelancers, and individuals exposed to FX rates, crypto volatility, and commodity prices lack a simple, low-cost hedging tool.
3. **Single-oracle fragility:** Market resolution is the weakest link in prediction markets. A single faulty, delayed, or manipulated oracle feed can mis-settle a market and wipe out participants.

---

## 2. Product Vision & Solution

Predictra is a global binary (**YES / NO**) prediction market built on Stellar for **hedging real-world financial risk** (asset prices, FX rates, commodities).

It combines three core pillars:
1. **Objective Binary Hedging Markets:** Verifiable price/rate questions (e.g., *"XLM above $0.15 on Dec 28, 2026?"* or *"EUR/USD above 1.10 at end of month?"*).
2. **Multi-Oracle Median Resolution:** Aggregates price feeds from **Reflector**, **RedStone**, and **Chainlink**, settling on the **median** rather than any single source.
3. **Circuit Breaker & Dispute Refund:** If the spread across oracle readings exceeds a configured tolerance (`max_deviation_bps`), resolution is automatically paused (`Disputed`). If consensus is not restored before `dispute_deadline`, all participants can claim a full `refund`.

---

## 3. Target Users

- **Global SMEs & Freelancers:** Earn in USD while paying expenses in local currency, seeking simple FX downside protection.
- **Crypto Traders & Holders:** Seeking short-term, non-leveraged price hedging without complex perpetuals or order books.
- **Commodity-Exposed Businesses (Roadmap):** Future expansion into commodity and weather-linked hedging markets.

---

## 4. Functional Requirements (MVP)

### 4.1 Smart Contract (`packages/contracts/market`)
| Requirement | Function | Acceptance Criteria |
|---|---|---|
| Initialize contract | `initialize` | Stores admin, settlement token (Testnet USDC SAC), `max_deviation_bps`, and `dispute_window`. |
| Create market | `create_market` | Creates binary YES/NO market with `asset_symbol`, `strike_price` (1e7 scaled), and future `end_time`. |
| Buy position | `buy_position` | Transfers settlement token into parimutuel pool, updates `total_yes` / `total_no` and user `Position`. |
| Multi-oracle median & circuit breaker | `resolve` | Computes median of oracle prices. If spread `> max_deviation_bps`, transitions to `Disputed`; otherwise transitions to `Resolved` with `outcome = median >= strike_price`. |
| Winner payout | `claim` | Transfers proportional parimutuel payout `(winning_stake * total_pool) / total_winning_pool`. |
| Dispute refund | `refund` | If `Disputed` and `now > dispute_deadline`, refunds `yes_amount + no_amount` to user. |

### 4.2 Backend API (`apps/api` — ElysiaJS)
- Non-custodial read & aggregation layer:
  - `GET /health` — Soroban RPC & oracle health check.
  - `GET /markets` & `GET /markets/:id` — Market list, implied probabilities, pool totals, status.
  - `GET /oracles/:asset` — Live/mock readings from Reflector, RedStone, Chainlink, median, spread in bps, and `breakerTripped` flag.
  - `POST /oracles/simulate-deviation` — Demo-only endpoint (`ENABLE_DEMO_SIMULATION=true`) to trigger single-oracle deviation for the 60-second judge demo.
  - `GET /portfolio/:address` — User positions, claimable/refundable amounts, and Stellar Expert explorer links.

### 4.3 Frontend Web App (`apps/web` — Next.js App Router)
- **Market List (`/`):** Filterable by category (`Crypto`, `FX`, `Commodity`), showing implied YES/NO probabilities, TVL, and countdown.
- **Market Detail (`/markets/[id]`):**
  - Trade box to buy YES or NO using Testnet USDC via Freighter wallet.
  - **Oracle Guard Panel:** Real-time display of Reflector, RedStone, and Chainlink prices, computed median, spread meter, and Circuit Breaker status badge.
  - **Resolution & Settlement Controls:** Resolve, Claim Payout, or Claim Refund actions with Stellar Expert transaction hash links.
- **Portfolio (`/portfolio`):** Active positions, claimable payouts, refunds, and on-chain transaction history.

---

## 5. Non-Functional & Hackathon Requirements

- **Transparency:** If testnet oracle availability is limited, mock/hybrid oracle mode must be clearly documented in `README.md`.
- **Reproducibility:** One-command local run documented in `README.md` / `AGENTS.md` (`docker-compose.yml` or `bun run dev`).
- **On-Chain Verifiability:** Deployed Stellar Testnet Contract IDs and sample transaction hashes documented for judges.
- **Out of Scope (Cut for MVP):** Complex order books / AMMs, sports & political markets, weather/logistics markets (roadmap), mainnet deployment, social/comment features, native mobile apps.

---

## 6. Success Metrics & 60-Second Judge Demo Flow

1. Open market *"XLM above $0.15?"* showing 62% implied YES probability.
2. Buy YES with 10 Testnet USDC via Freighter; probability updates and position is recorded on-chain.
3. Open the **Oracle Guard Panel** showing prices from Reflector, RedStone, and Chainlink alongside their median.
4. Simulate one oracle deviating sharply -> **Circuit Breaker trips** and market enters `Disputed` status.
5. Restore oracle consensus -> market resolves by median -> winner claims payout -> verify transaction hash on Stellar Expert.
