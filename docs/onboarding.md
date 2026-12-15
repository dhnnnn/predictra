# Predictra

> Hedge real-world risk with prediction markets on Stellar — settled by the median, not by manipulation.

**Hackathon:** Stellar Hacks: Full Orbit (DoraHacks)
**Deadline:** 30 Desember 2026 pukul 03.00 WIB (countdown DoraHacks; teks rules menulis 29 Desember)
**Target submit internal:** 28 Desember 2026
**Status:** Nama dan ide dikunci 15 Desember 2026

---

## 1. Apa itu Predictra?

Predictra adalah prediction market global untuk **hedging risiko nyata**, dibangun di Stellar. Bukan pasar taruhan olahraga atau politik, melainkan pasar binary YES/NO untuk risiko yang dihadapi bisnis dan individu di semua negara: harga aset, kurs mata uang, dan harga komoditas.

Pembeda utamanya adalah resolusi **multi-oracle dengan circuit breaker**. Pasar tidak diselesaikan berdasarkan satu sumber harga, melainkan nilai median dari beberapa oracle. Jika oracle tidak sepakat melewati ambang toleransi, resolusi ditunda sampai ada konsensus, atau taruhan dikembalikan. Dengan begitu, satu harga yang salah atau dimanipulasi tidak bisa menghancurkan pasar.

## 2. Masalah

- Prediction market sedang meledak secara global. Volume November 2026 sekitar US$147,7 miliar, didominasi Kalshi dan Polymarket. Namun Stellar belum memiliki pasar seperti ini.
- Pasar yang ada berfokus pada olahraga dan politik, bukan alat hedging untuk bisnis.
- Resolusi pasar adalah titik terlemahnya: satu oracle yang salah, terlambat, atau dimanipulasi dapat menentukan hasil dan merugikan semua peserta. Penyelenggara hackathon sendiri memperingatkan bahwa bagian tersulit prediction market adalah pasar yang tidak hancur pada harga buruk pertama.
- Bisnis kecil, freelancer, dan individu yang terpapar kurs serta harga komoditas tidak punya alat hedging yang sederhana dan terjangkau.

## 3. Solusi

Predictra menggabungkan tiga hal:

1. **Pasar hedging binary** — pertanyaan YES/NO yang objektif, misalnya "XLM di atas $0,15 pada 28 Desember 2026?" atau "EUR/USD di atas 1,10 akhir bulan ini?"
2. **Resolusi multi-oracle** — harga dibaca dari Reflector, RedStone, dan Chainlink, lalu diambil mediannya.
3. **Circuit breaker** — jika selisih antar-oracle melewati ambang, resolusi ditunda. Jika konsensus tidak tercapai sampai batas waktu sengketa, semua taruhan di-refund.

Settlement memakai stablecoin di Stellar testnet, dengan opsi EURC/USDT0 sebagai diferensiasi tambahan bila waktu memungkinkan.

## 4. Kenapa masuk tema Stellar Hacks: Full Orbit?

Tema hackathon adalah retrospeksi teknologi Stellar sepanjang 2026, tanpa tema wajib dan tanpa teknologi wajib. Predictra selaras karena:

- Prediction market disebut eksplisit di tab Ideas resmi, kategori Wild: "a market Stellar doesn't have yet".
- Multi-oracle adalah ide resmi "price guard" di kategori Mild, memakai oracle baru 2026: Reflector, RedStone, Chainlink.
- Settlement stablecoin memakai stablecoin yang berkembang di Stellar pada 2026.
- Smart contract dibangun dengan Soroban di Protocol 30 "Bell".
- Login passkey dan sponsored fees (ide resmi "no seed phrase, no fees") adalah peningkatan opsional bila pipeline utama sudah jalan.

## 5. Target pengguna

- SME dan freelancer global yang terpapar kurs, misalnya dibayar USD tetapi biaya dalam mata uang lokal.
- Trader dan holder kripto yang ingin hedge jangka pendek tanpa leverage.
- Bisnis yang terpapar harga komoditas dan cuaca (pasar lanjutan di roadmap).

## 6. Cara kerja

1. Pengguna membuka daftar pasar dan memilih pasar, misalnya "BTC di atas $100.000 akhir minggu ini?"
2. Pengguna membeli posisi YES atau NO dengan stablecoin testnet.
3. Mekanisme pool parimutuel sederhana: taruhan YES dan NO masuk ke pool yang sama. Probabilitas tersirat adalah porsi pool tiap sisi dan ditampilkan sebagai persentase. Pemenang berbagi pool sebanding dengan taruhannya.
4. Saat pasar berakhir, kontrak membaca harga dari 2–3 oracle dan mengambil nilai median.
5. Circuit breaker memeriksa kesepakatan oracle:
   - Sepakat: pasar ter-resolve berdasarkan median.
   - Tidak sepakat melewati ambang: resolusi ditunda, status pasar menjadi paused/disputed.
   - Tidak ada konsensus sampai batas sengketa: taruhan di-refund.
6. Pemenang mengklaim payout dari kontrak. Semua transaksi tercatat on-chain dan dapat diverifikasi lewat contract ID dan transaction hash.

## 7. Scope MVP

### Wajib
- Buat pasar harga/kurs (seed pasar untuk demo).
- Beli posisi YES/NO dan lihat probabilitas serta posisi sendiri.
- Resolusi median multi-oracle.
- Circuit breaker dan refund saat sengketa.
- Klaim kemenangan.
- UI: daftar pasar, detail pasar, panel oracle, portofolio/riwayat transaksi.
- README jelas, instruksi run satu perintah, contract ID dan tx hash contoh.

### Dipotong
- Order book dan AMM kompleks.
- Pasar olahraga dan politik.
- Pasar cuaca dan logistik (roadmap).
- Mainnet.
- Fitur sosial/komentar.
- Aplikasi mobile native.

## 8. Arsitektur

- **Smart contract:** Soroban (Rust), Soroban Rust SDK 30.0.0, Protocol 30.
- **Jaringan:** Stellar testnet.
- **Oracle:** Reflector, RedStone, Chainlink. Jika oracle testnet terbatas, gunakan mode mock oracle yang dinyatakan jujur di README, dengan jalur oracle asli bila tersedia.
- **Settlement:** stablecoin testnet (USDC; EURC/USDT0 opsional).
- **Frontend:** web app dengan daftar pasar, detail pasar, panel oracle, dan portofolio.
- **Tooling:** Stellar CLI 30.0.1, Scaffold Stellar, JavaScript SDK 17.4.0.

Fungsi kontrak inti:
- `create_market` — membuat pasar dengan aset, strike price, dan waktu berakhir.
- `buy_position` — membeli posisi YES/NO.
- `resolve` — membaca oracle, menghitung median, memeriksa circuit breaker.
- `claim` — pemenang mengklaim payout.
- `refund` — pengembalian taruhan bila sengketa tidak mencapai konsensus.

## 9. Demo 60 detik untuk juri

1. Buka pasar "XLM di atas $0,15?" — probabilitas YES 62%.
2. Beli YES 10 USDC testnet. Probabilitas bergerak dan posisi tercatat.
3. Tunjukkan panel oracle: harga dari Reflector, RedStone, Chainlink, dan mediannya.
4. Simulasikan satu oracle menyimpang jauh. Circuit breaker aktif dan resolusi ditunda. Ini momen pembeda.
5. Oracle kembali sepakat. Resolusi berjalan, klaim payout, tampilkan tx hash di explorer.

## 10. Rencana build

- **15–16 Des:** Setup repo dan Scaffold Stellar. Deploy kontrak hello-world ke testnet dan buktikan pipeline jalan.
- **17–20 Des:** Kontrak inti: pool parimutuel, resolusi median oracle, circuit breaker, klaim/refund. Tes di testnet.
- **21–24 Des:** Frontend dan alur demo end-to-end. Freeze fitur 24 Des.
- **25–26 Des:** Polish UI, README, AGENTS.md, uji clone bersih.
- **27 Des:** Video demo dan teks submission DoraHacks.
- **28 Des:** Submit. Sisa waktu hanya untuk perbaikan darurat.
- **30 Des 03.00 WIB:** Deadline resmi.

Aturan main: jika pada 20 Des kontrak inti belum jalan di testnet, potong scope, jangan tambah fitur. Juri akan clone, build, dan menjalankan submission sendiri; klaim yang tidak terverifikasi dianggap tidak dikerjakan.

## 11. Risiko dan mitigasi

- **Terlihat klon Polymarket** — framing hedging risiko nyata dan multi-oracle guard sebagai fitur utama, bukan tempelan.
- **Likuiditas dingin** — pool parimutuel tidak membutuhkan market maker; seed pasar demo dengan posisi awal.
- **Oracle testnet terbatas** — mode mock oracle dinyatakan jujur di README.
- **Kesan gambling/regulasi** — hanya pasar harga/kurs objektif, testnet, bahasa hedging dan proteksi risiko, tanpa olahraga/politik.
- **Scope melebar** — freeze fitur 24 Des dan target submit 28 Des.

## 12. Rubrik juri

Working product 30 · Innovation 25 · Market fit 25 · Code quality 20.

Kekuatan Predictra: market fit tinggi karena prediction market adalah tren terbesar di AS, negara asal Stellar, dan produknya global. Inovasi ada pada resolusi anti-manipulasi. Working product realistis di testnet dalam 14 hari.

## 13. Checklist submission

- [ ] Repo open-source publik dengan source code lengkap.
- [ ] README: fungsi, target pengguna, cara menjalankan, bagian yang belum selesai/mocked dinyatakan jujur.
- [ ] Berjalan di Stellar testnet dengan contract ID dan transaction hash untuk verifikasi.
- [ ] Instruksi "How to run" satu perintah di README atau AGENTS.md.
- [ ] Live link demo (bila ada).
- [ ] Video demo (opsional, sangat disarankan).
- [ ] Teks submission DoraHacks.
- [ ] Submit sebelum 28 Desember 2026.
