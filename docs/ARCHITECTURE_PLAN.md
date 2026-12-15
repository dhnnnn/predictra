# Predictra — Architecture & Execution Plan

> Arsitektur teknis lengkap monorepo, smart contract Soroban, API ElysiaJS, dan frontend Next.js.
> Selaras dengan `docs/onboarding.md` (Stellar Hacks: Full Orbit, target submit 28 Des 2026).

---

## 1. Struktur Monorepo (`bun` workspaces + `turbo`)

```
predictra/
├── apps/
│   ├── web/                  # Next.js 15 (App Router) → Vercel
│   ├── api/                  # ElysiaJS (Bun) → Cloudflare Workers / Docker
│   └── indexer/              # Oracle poller + Soroban event sync → CF Cron / Worker
├── packages/
│   ├── contracts/            # Soroban (Rust, soroban-sdk 30.0.0) → Stellar Testnet
│   ├── shared/               # Chain config, contract ID, types, oracle threshold
│   └── sdk/                  # Client wrapper (@stellar/stellar-sdk 17.4.0)
├── turbo.json
├── package.json
├── docker-compose.yml
├── Dockerfile
├── README.md
└── AGENTS.md                 # Instruksi 1-perintah run untuk juri
```

---

## 2. Smart Contract (`packages/contracts` — Soroban Rust)

**Target:** `soroban-sdk = "30.0.0"`, Protocol 30 "Bell", Stellar Testnet, settlement token Testnet USDC (SAC / Stellar Asset Contract).

### State & Storage (`DataKey`)

- `Admin` -> `Address`
- `Token` -> `Address` (USDC testnet SAC)
- `OracleConfig` -> `{ feeds: Vec<Address>, max_deviation_bps: u32, dispute_window: u64 }`
- `MarketCount` -> `u64`
- `Market(u64)` -> struct `Market`:
  - `id: u64`
  - `asset_symbol: Symbol` (contoh: `XLM`, `BTC`, `EURUSD`)
  - `strike_price: i128` (scaled `1e7`)
  - `end_time: u64`
  - `dispute_deadline: u64`
  - `total_yes: i128`
  - `total_no: i128`
  - `status: MarketStatus` (`Open | Disputed | Resolved | Refunded`)
  - `outcome: Option<bool>` (`Some(true)` = YES, `Some(false)` = NO)
  - `resolved_price: Option<i128>`
- `Position(u64, Address)` -> `{ yes_amount: i128, no_amount: i128, claimed: bool }`

### Fungsi Inti

1. `initialize(env, admin, token, max_deviation_bps, dispute_window)`
2. `create_market(env, creator, asset_symbol, strike_price, end_time) -> u64`
   - Validasi `end_time > ledger.timestamp()`.
3. `buy_position(env, buyer, market_id, is_yes, amount)`
   - `buyer.require_auth()`, cek `status == Open` & `now < end_time`.
   - Transfer USDC dari `buyer` ke kontrak via `token::Client`.
   - Update `total_yes` / `total_no` dan `Position`.
4. `resolve(env, market_id, oracle_prices: Vec<OracleReading>)`
   - Cek `now >= end_time` & `status == Open | Disputed`.
   - Baca harga dari 3 sumber (Reflector contract cross-call jika tersedia di testnet, atau oracle adapter dengan mode mock terdokumentasi).
   - Hitung **median** dari 3 harga.
   - **Circuit Breaker:** hitung selisih `(max - min) * 10_000 / median`.
     - Jika `> max_deviation_bps` (misal `500` bps = 5%): set `status = Disputed`, emit event `MarketDisputed`, tunda resolusi.
     - Jika `<= max_deviation_bps`: set `status = Resolved`, `outcome = median >= strike_price`, `resolved_price = median`, emit `MarketResolved`.
5. `claim(env, claimer, market_id) -> i128`
   - Cek `status == Resolved`, `!claimed`.
   - Hitung parimutuel payout: `(user_winning_stake * (total_yes + total_no)) / total_winning_pool`.
   - Transfer USDC ke `claimer`.
6. `refund(env, user, market_id) -> i128`
   - Berlaku jika `status == Disputed` dan `now > dispute_deadline` (atau `Refunded`).
   - Kembalikan `yes_amount + no_amount` ke `user`.

### Demo Helper (untuk skenario juri §9 `onboarding.md`)

- `MockOracle` contract di `packages/contracts/mock-oracle` dengan `set_price(feed_id, price)` agar demo 60 detik dapat mensimulasikan 1 oracle menyimpang jauh -> circuit breaker aktif -> oracle kembali sepakat -> resolve.

---

## 3. Arsitektur API (`apps/api` — ElysiaJS + Bun)

**Peran API:** Non-custodial (semua dana & payout tetap on-chain di Soroban). API berfungsi sebagai **read-layer cepat, agregator oracle, transaction builder helper, dan event cache**.

### Struktur Folder `apps/api`

```
apps/api/src/
├── index.ts                  # Elysia app + CORS + OpenAPI + CF Worker adapter
├── config/env.ts             # RPC URL, Horizon URL, Contract IDs, Oracle mode (live|mock)
├── routes/
│   ├── health.ts             # GET /health (cek koneksi Soroban RPC + status oracle)
│   ├── markets.ts            # GET /markets, GET /markets/:id, GET /markets/:id/history
│   ├── oracles.ts            # GET /oracles/:asset, POST /oracles/simulate-deviation
│   ├── portfolio.ts          # GET /portfolio/:address
│   └── tx.ts                 # POST /tx/build-buy, POST /tx/build-resolve (unsigned XDR)
└── services/
    ├── soroban.ts            # Query Soroban RPC (simulateTransaction / getEvents)
    ├── oracle-aggregator.ts  # Fetch Reflector, RedStone, Chainlink + median & spread
    └── cache.ts              # In-memory / KV cache (market list & oracle feed)
```

### Kontrak Endpoint Utama

- `GET /health` -> status koneksi Soroban RPC & oracle feeds.
- `GET /markets` -> list pasar + implied probability (`total_yes / total_pool * 100`) + status.
- `GET /markets/:id` -> detail pasar, posisi pool, status circuit breaker.
- `GET /oracles/:asset` -> harga dari 3 sumber (`reflector`, `redstone`, `chainlink`), nilai `median`, `spread_bps`, `breaker_tripped: boolean`.
- `POST /oracles/simulate-deviation` -> khusus demo mode (`ENABLE_DEMO_SIMULATION=true`), memicu deviasi 1 oracle untuk demo circuit breaker 60 detik.
- `GET /portfolio/:address` -> agregasi `Position` per pasar + link Stellar Expert testnet.
- `POST /tx/build-buy` & `POST /tx/build-resolve` -> helper pembuat unsigned XDR untuk disign di wallet.

---

## 4. Arsitektur Frontend (`apps/web` — Next.js App Router)

**Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, `@stellar/stellar-sdk` 17.4.0, `@stellar/freighter-api`, TanStack Query.

### Struktur Halaman & Komponen

```
apps/web/src/
├── app/
│   ├── layout.tsx            # Navbar (Wallet connect + Testnet badge + Faucet link)
│   ├── page.tsx              # Market List + Filter kategori (Crypto, FX, Commodity)
│   ├── markets/[id]/page.tsx # Detail pasar, Buy YES/NO, Oracle Guard panel, Resolve/Claim/Refund
│   └── portfolio/page.tsx    # Posisi aktif, tombol Claim/Refund, riwayat tx + Explorer hash
├── components/
│   ├── WalletButton.tsx      # Connect Freighter + tampilkan saldo USDC testnet
│   ├── MarketCard.tsx        # Judul pasar, probability bar (YES% vs NO%), TVL, countdown
│   ├── TradeBox.tsx          # Input USDC, estimasi payout parimutuel, submit tx Soroban
│   ├── OracleGuardPanel.tsx  # Tabel 3 oracle (Reflector/RedStone/Chainlink), median, spread, status breaker
│   └── DemoControls.tsx      # Toggle simulasi deviasi oracle (hanya tampil di mode demo/testnet)
└── lib/
    ├── stellar.ts            # Sign & submit XDR via Freighter, poll tx confirmation
    └── api.ts                # Typed fetch ke apps/api
```

### Alur Transaksi di FE

1. User pilih pasar & sisi (`YES`/`NO`), masukkan nominal USDC.
2. FE pakai `packages/sdk` (atau `/tx/build-buy`) -> rakit transaksi Soroban `buy_position` -> simulate di Soroban RPC -> minta signature Freighter -> submit ke testnet.
3. Tampilkan toast dengan `tx_hash` + link `stellar.expert/explorer/testnet/tx/<hash>`.
4. Saat pasar berakhir: `OracleGuardPanel` menampilkan 3 harga + median. User/keeper klik **Resolve**:
   - Normal -> `Resolved` -> tombol **Claim Payout** aktif.
   - Oracle menyimpang -> status **Disputed (Circuit Breaker Active)** -> jika lewat `dispute_deadline`, tombol **Refund** aktif.

---

## 5. Packages Bersama (`shared` & `sdk`)

- `packages/shared`:
  - `NETWORK_PASSPHRASE`, `SOROBAN_RPC_URL`, `HORIZON_URL`, `USDC_TESTNET_ADDRESS`, `MARKET_CONTRACT_ID`.
  - Tipe `Market`, `MarketStatus`, `OracleFeed`, `Position`.
  - Pure helper `computeMedian(prices)` dan `computeSpreadBps(prices)` (identik dengan logika kontrak agar UI konsisten).
- `packages/sdk`:
  - Class `PredictraClient`: `getMarkets()`, `buildBuyPositionTx()`, `buildResolveTx()`, `buildClaimTx()`, `buildRefundTx()`.
  - Dipakai oleh `apps/web`, `apps/api`, dan skrip CLI test.

---

## 6. Roadmap Eksekusi Bertahap (Sesuai Timeline Onboarding)

1. **Fase 1 (15–16 Des) — Scaffold & Pipeline:**
   - Init root `package.json` (bun workspaces), `turbo.json`, `packages/shared`.
   - Init `packages/contracts` (Soroban) + deploy skeleton ke Stellar Testnet, verifikasi Stellar CLI 30.0.1.
   - Init `apps/api` (ElysiaJS `/health`) & `apps/web` (Next.js).
2. **Fase 2 (17–20 Des) — Core Smart Contract (Gate Kritis):**
   - Implementasi `create_market`, `buy_position`, `resolve` (median + circuit breaker), `claim`, `refund` + `MockOracle`.
   - Unit test (`cargo test`) untuk normal resolve, circuit breaker trip, dan refund.
   - Deploy ke Stellar Testnet, seed 3 pasar demo, catat Contract ID & tx hash.
3. **Fase 3 (21–24 Des) — API, SDK & Frontend E2E (Feature Freeze 24 Des):**
   - Implementasi `packages/sdk` & `apps/api` (`/markets`, `/oracles`, `/portfolio`).
   - Implementasi UI Next.js (`MarketList`, `TradeBox`, `OracleGuardPanel`, `Portfolio`).
   - Uji alur demo 60 detik end-to-end di testnet.
4. **Fase 4 (25–28 Des) — Polish & Submission:**
   - `docker-compose.yml` + `AGENTS.md` (1-command run).
   - `README.md` lengkap (jujur dokumentasikan mode mock/hybrid oracle, contract ID, sample tx hash).
   - Uji clean clone & submit DoraHacks sebelum 28 Des 2026.
