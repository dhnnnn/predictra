# Predictra — Monorepo Blueprint

> Target layout untuk discaffold. Selaras dengan `docs/onboarding.md` (Stellar Hacks: Full Orbit, target submit 28 Des 2026).
> Semua folder memetakan ke hosting/hosting gratis atau on-chain (Stellar testnet).

## Structure

```
predictra/
├── apps/
│   ├── web/            # Next.js 15 (App Router) + Freighter + Stellar SDK → Vercel (root dir: apps/web)
│   ├── api/            # ElysiaJS (Bun): read-layer pasar, agregator oracle, tx builder → CF Workers
│   └── indexer/        # Event listener + poller oracle (Reflector/RedStone/Chainlink)
│                       #   + monitor circuit breaker → CF scheduled worker (cron) atau Fly.io
│   │
├── packages/
│   ├── contracts/      # Soroban (Rust), Soroban Rust SDK 30.0.0, Protocol 30 "Bell"
│   │                   #   predictra_market: create_market, buy_position, resolve,
│   │                   #   claim, refund → deploy ke Stellar testnet (no hosting)
│   ├── shared/         # Chain constants (Stellar testnet), tipe TS bersama,
│   │                   #   config oracle & ambang circuit breaker (dipakai web & indexer)
│   └── sdk/            # Client SDK publik (wrapper Stellar JavaScript SDK 17.4.0)
│
├── turbo.json          # Turborepo pipelines (build/test/deploy)
├── package.json        # bun/pnpm workspaces
├── Dockerfile          # Submission Docker image
├── docker-compose.yml  # One-command local run (web + indexer + localnet/testnet)
├── AGENTS.md           # Instruksi "How to run" satu perintah (untuk juri)
└── docs/               # Project documentation (onboarding.md, blueprint ini)
```

## Deployment map (semua gratis)

| Folder | Platform | Notes |
|---|---|---|
| apps/web | Vercel (atau static hosting) | Set Root Directory = `apps/web`; auto-deploy on push; live link demo untuk submission |
| apps/api | Cloudflare Workers | ElysiaJS Workers-compatible; read-layer pasar, agregator oracle & tx builder |
| apps/indexer | CF scheduled worker (cron trigger) atau Fly.io | Poll harga oracle + event pasar tiap 1–5 menit; fallback: jalankan lokal via docker-compose |
| packages/contracts | — (on-chain) | Deploy ke Stellar testnet via Stellar CLI 30.0.1 / Scaffold Stellar; submit contract ID + tx hash |
| packages/shared, sdk | — | Dibundle ke apps; source di repo saja |
| Root Docker | Docker Hub (free public repo) | Fallback requirement "packaged Docker image" |

## Key configs

- `Cargo.toml` + `Soroban.toml` di packages/contracts (Soroban Rust SDK 30.0.0, target testnet)
- `wrangler.toml` di apps/indexer (Workers + cron trigger, bila pakai CF)
- `vercel.json` opsional di apps/web
- Definisi chain Stellar testnet + alamat kontrak + config oracle (Reflector, RedStone, Chainlink) di packages/shared
- Mode **mock oracle** didokumentasikan jujur di README bila oracle testnet terbatas (lihat §11 onboarding)

## Kontrak inti (packages/contracts)

| Fungsi | Deskripsi |
|---|---|
| `create_market` | Buat pasar: aset, strike price, waktu berakhir |
| `buy_position` | Beli posisi YES/NO dengan stablecoin testnet (pool parimutuel) |
| `resolve` | Baca 2–3 oracle → median → cek circuit breaker |
| `claim` | Pemenang klaim payout |
| `refund` | Refund semua taruhan bila sengketa tidak capai konsensus |

## Workflow harian (dari rencana build)

1. **15–16 Des:** Scaffold monorepo ini, deploy kontrak hello-world ke testnet, pastikan pipeline turbo jalan.
2. **17–20 Des:** Kontrak inti di packages/contracts + tes. **Gate: kontrak inti harus jalan di testnet, else potong scope.**
3. **21–24 Des:** apps/web + indexer, alur demo end-to-end. Freeze fitur 24 Des.
4. **25–26 Des:** Polish UI, README, AGENTS.md, uji clone bersih.
5. **27–28 Des:** Video demo + submit DoraHacks (checklist lengkap di `onboarding.md` §13).

## Definisi "done" per paket

- `contracts`: lolos `cargo test` + ter-deploy testnet, contract ID tercatat.
- `web`: alur demo 60 detik (onboarding §9) jalan mulus tanpa setup manual.
- `indexer`: harga oracle tampil di panel + circuit breaker ter-trigger pada oracle menyimpang.
- `sdk`: contoh skrip buy/resolve/claim berjalan satu perintah.
