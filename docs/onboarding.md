# Predictra

> Hedge real-world risk with prediction markets on Stellar — settled by the median, not by manipulation.

**Hackathon:** Stellar Hacks: Full Orbit (DoraHacks)
**Deadline:** December 30, 2026 at 03:00 WIB (DoraHacks countdown; rules text states December 29)
**Internal Submission Target:** December 28, 2026
**Status:** Name and concept locked on December 15, 2026

---

## 1. What is Predictra?

Predictra is a global prediction market for **hedging real-world risk**, built on Stellar. Rather than sports or political betting, it provides binary YES/NO markets for financial risks faced by businesses and individuals worldwide: asset prices, FX rates, and commodity prices.

Its core differentiator is **multi-oracle resolution with a circuit breaker**. Markets do not settle on a single price feed; instead, they compute the median across multiple oracles. If the oracles disagree beyond a tolerance threshold, resolution is paused until consensus is restored, or stakes are refunded. This prevents a single faulty or manipulated price feed from breaking the market.

## 2. The Problem

- Prediction markets are surging globally (~$147.7B in November 2026 volume, led by Kalshi and Polymarket), yet Stellar has no native prediction market.
- Existing markets focus on sports and politics rather than practical hedging tools for businesses.
- Market resolution is the weakest point: one faulty, delayed, or manipulated oracle can dictate outcomes and harm all participants. The hackathon organizers themselves warn that the hardest part of a prediction market is surviving the first bad price.
- Small businesses, freelancers, and individuals exposed to FX and commodity prices lack simple, affordable hedging instruments.

## 3. The Solution

Predictra combines three components:

1. **Binary hedging markets** — objective YES/NO questions, e.g., *"XLM above $0.15 on December 28, 2026?"* or *"EUR/USD above 1.10 at end of month?"*
2. **Multi-oracle resolution** — reads prices from Reflector, RedStone, and Chainlink, then takes the median.
3. **Circuit breaker** — if the spread between oracles exceeds the threshold, resolution is paused. If consensus is not reached before the dispute deadline, all stakes are refunded.

Settlement uses stablecoins on Stellar Testnet, with EURC/USDT0 as optional differentiators if time permits.

## 4. Why It Fits Stellar Hacks: Full Orbit

The hackathon theme is a retrospective of Stellar technology throughout 2026, with no mandatory track or tech stack. Predictra aligns directly:

- Prediction markets are explicitly listed on the official Ideas tab under **Wild**: *"a market Stellar doesn't have yet"*.
- Multi-oracle resolution matches the official **Mild** idea *"price guard"*, leveraging 2026 oracle integrations: Reflector, RedStone, and Chainlink.
- Stablecoin settlement leverages stablecoins growing on Stellar in 2026.
- Smart contracts are built with Soroban on Protocol 30 "Bell".
- Passkey login and sponsored fees (official idea *"no seed phrase, no fees"*) are optional enhancements once the core pipeline is working.

## 5. Target Users

- Global SMEs and freelancers exposed to FX risk (e.g., paid in USD while operating costs are in local currency).
- Crypto traders and holders seeking short-term, non-leveraged hedging.
- Businesses exposed to commodity and weather risks (future roadmap markets).

## 6. How It Works

1. A user browses the market list and selects a market, e.g., *"BTC above $100,000 this week?"*
2. The user buys a YES or NO position using Testnet stablecoins.
3. Simple parimutuel pool mechanism: YES and NO stakes go into a shared pool. Implied probability is each side's share of the pool, displayed as a percentage. Winners share the pool proportionally to their stake.
4. When the market ends, the contract reads prices from 2–3 oracles and computes the median.
5. The circuit breaker checks oracle agreement:
   - Consensus: the market resolves based on the median.
   - Deviation exceeds threshold: resolution is paused and the market enters `Disputed` status.
   - No consensus by `dispute_deadline`: all stakes are refunded.
6. Winners claim their payout from the contract. Every transaction is recorded on-chain and verifiable via Contract ID and transaction hash.

## 7. MVP Scope

### Must-Have
- Create price/FX markets (seeded demo markets).
- Buy YES/NO positions and view implied probabilities and user positions.
- Multi-oracle median resolution.
- Circuit breaker and refund on unresolved disputes.
- Claim winnings.
- UI: market list, market detail, oracle panel, portfolio/transaction history.
- Clear `README.md`, one-command run instructions, sample Contract ID and tx hash.

### Cut from MVP
- Complex order books and AMMs.
- Sports and political markets.
- Weather and logistics markets (roadmap).
- Mainnet deployment.
- Social/comment features.
- Native mobile apps.

## 8. Architecture

- **Smart Contract:** Soroban (Rust), Soroban Rust SDK 30.0.0, Protocol 30.
- **Network:** Stellar Testnet.
- **Oracles:** Reflector, RedStone, Chainlink. Where testnet oracle feeds are limited, use a mock oracle mode documented honestly in `README.md`, with live oracle adapters where available.
- **Settlement:** Testnet stablecoin (USDC; EURC/USDT0 optional).
- **Frontend:** Web app with market list, market detail, oracle panel, and portfolio.
- **Tooling:** Stellar CLI 30.0.1, Scaffold Stellar, `@stellar/stellar-sdk`.

Core contract functions:
- `create_market` — creates a market with asset symbol, strike price, and end time.
- `buy_position` — buys a YES or NO position.
- `resolve` — evaluates oracle readings, computes median, checks circuit breaker.
- `claim` — winner claims payout.
- `refund` — returns stakes if a dispute fails to reach consensus.

## 9. 60-Second Judge Demo

1. Open market *"XLM above $0.15?"* — YES probability at 62%.
2. Buy YES with 10 Testnet USDC. Probability updates and position is recorded.
3. Show the Oracle Guard Panel: prices from Reflector, RedStone, Chainlink, and their median.
4. Simulate one oracle deviating sharply. The circuit breaker trips and resolution is paused. This is the key differentiator.
5. Oracles return to consensus. Resolution succeeds, payout is claimed, and the transaction hash is shown on the explorer.

## 10. Build Plan

- **Dec 15–16:** Repo setup and monorepo scaffold. Verify contract tests and deploy skeleton to Testnet.
- **Dec 17–20:** Core contracts: parimutuel pool, oracle median resolution, circuit breaker, claim/refund. Test on Testnet.
- **Dec 21–24:** Frontend, API, and end-to-end demo flow. Feature freeze on Dec 24.
- **Dec 25–26:** Polish UI, `README.md`, `AGENTS.md`, clean clone test.
- **Dec 27:** Record demo video and draft DoraHacks submission text.
- **Dec 28:** Submit. Remaining time reserved strictly for emergency fixes.
- **Dec 30 03:00 WIB:** Official deadline.

Rule of thumb: if core contracts are not running on Testnet by Dec 20, cut scope rather than adding features. Judges will clone, build, and run the submission themselves; unverified claims are treated as unfinished.

## 11. Risks & Mitigations

- **Looking like a Polymarket clone** — frame real-world risk hedging and the multi-oracle price guard as primary features, not add-ons.
- **Cold liquidity** — parimutuel pools require no market makers; seed demo markets with initial positions.
- **Limited testnet oracles** — document mock/hybrid oracle mode honestly in `README.md`.
- **Gambling/regulatory perception** — strictly objective price/FX markets, testnet only, hedging and risk-protection framing, no sports or politics.
- **Scope creep** — feature freeze on Dec 24 and target submission on Dec 28.

## 12. Judging Rubric

Working product 30 · Innovation 25 · Market fit 25 · Code quality 20.

Predictra's edge: strong market fit (prediction markets are a major trend in the US, Stellar's home market, with a global product), clear innovation in anti-manipulation resolution, and a realistic Testnet working product within 14 days.

## 13. Submission Checklist

- [ ] Public open-source repository with complete source code.
- [ ] `README.md`: features, target users, how to run, and honest disclosure of any mocked/unfinished parts.
- [ ] Running on Stellar Testnet with Contract ID and transaction hash for verification.
- [ ] One-command "How to run" instructions in `README.md` or `AGENTS.md`.
- [ ] Live demo link (if available).
- [ ] Demo video (optional, strongly recommended).
- [ ] DoraHacks submission write-up.
- [ ] Submit before December 28, 2026.
