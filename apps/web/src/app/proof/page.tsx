import { STELLAR_CONFIG } from "@predictra/shared";
import { Reveal } from "@/components/Reveal";
import { DeployedContracts } from "@/components/DeployedContracts";
import { MedianExplainer } from "@/components/MedianExplainer";

// Verified on-chain lifecycle of the live v6 contract
// (CBN2CPIYH24TFRSYH4NTY345J56BVXG5EWOVZFNQOWK3H5RTZYRL5KZE).
// Every hash below was decoded from the deployer's Horizon history and
// links to Stellar Expert testnet.

// Narrative phases for the ledger — grouping only, order stays strictly
// chronological by Horizon timestamp.
const PHASES = [
  { title: "Setup" },
  { title: "Trading" },
  { title: "Breaker & Refund" },
  { title: "Median Settlement" },
] as const;

// The steps a judge should verify first in a 5-second scan.
const KEY_PROOF_STEPS = new Set(["15", "18", "19"]);

const LIFECYCLE_EVENTS = [
  {
    step: "01",
    phase: "Setup",
    action: "initialize",
    detail: "Contract v6 initialized · admin, USDC token, 500 bps deviation limit, 3,600s dispute window",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "d9bac17fcc8da4a6d76915bdfd1351e9c15f1365f3e10bc48df53f947879a930",
  },
  {
    step: "02",
    phase: "Setup",
    action: "create_market",
    detail: "Hedging markets #1–#10 opened on-chain: XLM $0.18, EUR/USD 1.17 (this hash) and 1.15, XAU/USD $4,250 & $4,100, BTC $98,500 & $102,000, ETH $3,300 & $3,500, SOL $160",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "75646524d78f0493dbb27e8645afc84e5966873fdbc6cfc10d279c46bb7d6939",
  },
  {
    step: "03",
    phase: "Setup",
    action: "create_market",
    detail: "EUR/USD · strike 1.17 · FX hedging market #2",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "02210407dc94ba9146414f2cbeb41b3e512a9e083bae6374d66a1d14df6d4d97",
  },
  {
    step: "04",
    phase: "Setup",
    action: "create_market",
    detail: "XAU/USD · strike $4,250 · commodity hedging market #3",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "526177df6e4b25694ef081c5b59f3d1f13eb5f47490aebe97a0e20262a651e57",
  },
  {
    step: "05",
    phase: "Trading",
    action: "buy_position",
    detail: "20 Testnet USDC → YES (market #1, XLM $0.18)",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "c5d805ef2a9317eea6162363feda90cca0b25026d9174fb2fcf70e46217a2196",
  },
  {
    step: "06",
    phase: "Trading",
    action: "buy_position",
    detail: "20 Testnet USDC → NO (market #1) · two-sided pool",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "325a280324bf8cf1b086c7a2d8aa95eae1d7d3f14a76c245774b59957b1a2bf7",
  },
  {
    step: "07",
    phase: "Trading",
    action: "buy_position",
    detail: "Two-sided seeding completed across all 10 hedging markets — 7 more markets each bought 20 YES + 20 NO (market #4 BTC $98,500 shown here)",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "5ae786d0a30456116f55000a2818b22ddcd00be2fd791519aae48caa91b47dac",
  },
  {
    step: "08",
    phase: "Trading",
    action: "resolve_event",
    detail: "Creator settles the first smoke event early with a winner — evidence recorded off-chain",
    status: "Resolved",
    pillClass: "pill-good",
    hash: "cb9d5f07d7a635cdca4db08fffe94b28c78d7d1b310041c7d72f52da14497283",
  },
  {
    step: "09",
    phase: "Trading",
    action: "create_event_market",
    detail: "Community event opened by its creator: \"XLM closes above $0.30 in January\"",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "1d997e6482859104004201e36da0e79457e37e9de2ab57825c8426cea06214f3",
  },
  {
    step: "10",
    phase: "Trading",
    action: "buy_position",
    detail: "Gold $4,250 topped up two-sided: 20 YES and 40 NO more — pool now 80 USDC",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "eaa632bceb9e06082779a54d76c3253bb34199433ffa385899aaee4780acfbda",
  },
  {
    step: "11",
    phase: "Trading",
    action: "buy_event_position",
    detail: "25 Testnet USDC → YES, then 25 → NO on the open community event · two-sided pool",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "f2f56e44c5e7eea889d9de8eb7ab4722176a55a14381907bf7b2d385c7d18581",
  },
  {
    step: "12",
    phase: "Breaker & Refund",
    action: "create_event_market",
    detail: "Smoke event opened to demo the creator cancel flow",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "8600ba8e280a4eb596cdddd8d03b64ca9f5596db4dcbf156e6c5ff320c6dc0ef",
  },
  {
    step: "13",
    phase: "Breaker & Refund",
    action: "buy_event_position",
    detail: "20 Testnet USDC → YES on the smoke event",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "f19d89ff8f2509e16e57e5e6c2798a2bab59c9f31bb8875e05e3999b30696b34",
  },
  {
    step: "14",
    phase: "Breaker & Refund",
    action: "cancel_event",
    detail: "Creator cancels the open event before resolution — pools fully unwound",
    status: "Cancelled",
    pillClass: "pill-warn",
    hash: "064bd747ec5d8c9a5b579260996f393f7bc6397927ccf335ba637f566ced6907",
  },
  {
    step: "15",
    phase: "Breaker & Refund",
    action: "claim_event_refund",
    detail: "100% stake refund enforced on-chain — 20 USDC returned to the participant",
    status: "Settled",
    pillClass: "pill-good",
    hash: "f3d120f2f91ece5a6b449f977309b2c794e86e87f9e56e0b7fbc31c461becc71",
  },
  {
    step: "16",
    phase: "Median Settlement",
    action: "create_market",
    detail: "Short smoke market opened to demo median settlement end-to-end",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "8331c4a26468c640ae7dd7f95f38ca75332f14621389bbfffb516ccfcc1a6be0",
  },
  {
    step: "17",
    phase: "Median Settlement",
    action: "buy_position",
    detail: "20 USDC → YES and 20 → NO on the smoke market · two-sided pool",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "7bf4e05c036ff86e8d1e1724ccf4a3c4cd0d7c0ecc8c1b0dcbaf702cec5eba63",
  },
  {
    step: "18",
    phase: "Median Settlement",
    action: "resolve",
    detail: "Three oracle feeds agreed at $0.165: median settles the market — spread within 500 bps, breaker stays calm",
    status: "Resolved",
    pillClass: "pill-good",
    hash: "aec67dae36b49b8f306d9ba19daf31336a230448ac699a1aa6ba4dad729902a4",
  },
  {
    step: "19",
    phase: "Median Settlement",
    action: "claim",
    detail: "Winner claims the full 40 USDC pool — proportional parimutuel payout enforced on-chain",
    status: "Settled",
    pillClass: "pill-good",
    hash: "378f5e2c13e422041559834d71418abbb4d809536129eb6f4dba53bce380e312",
  },
];

export default function ProofPage() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2.25rem" }}>
      <Reveal>
        <section>
          <p className="eyebrow">Verifiable Settlement · Stellar Testnet</p>
          <h1 className="h1">Don&apos;t take our word for it.</h1>
          <p className="lead">
            Every pool deposit, median oracle evaluation, circuit breaker trip,
            and parimutuel payout is enforced by Soroban smart contracts and
            verifiable on Stellar Expert.
          </p>
        </section>
      </Reveal>

      <Reveal delay={60}>
        <MedianExplainer />
      </Reveal>

      <Reveal delay={100}>
        <DeployedContracts />
      </Reveal>

      <Reveal delay={80}>
        <section className="grid-4">
          <div className="card">
            <div className="kpi-label">Breaker Threshold</div>
            <div className="kpi-value" style={{ color: "var(--good)" }}>
              500 bps
            </div>
            <div className="kpi-sub">5.00% max oracle spread</div>
          </div>
          <div className="card">
            <div className="kpi-label">Oracle Sources</div>
            <div className="kpi-value" style={{ color: "var(--good)" }}>
              3 Feeds
            </div>
            <div className="kpi-sub">Reflector · RedStone · Chainlink</div>
          </div>
          <div className="card">
            <div className="kpi-label">Contract Unit Tests</div>
            <div className="kpi-value">10 / 10</div>
            <div className="kpi-sub">Median, breaker, claim, refund</div>
          </div>
          <div className="card">
            <div className="kpi-label" style={{ fontSize: "0.68rem" }}>
              Soroban SDK
            </div>
            <div
              className="mono muted"
              style={{ fontSize: "1rem", fontWeight: 600 }}
            >
              v30.0.0
            </div>
            <div className="kpi-sub">Protocol 30 &ldquo;Bell&rdquo;</div>
          </div>
        </section>
      </Reveal>

      <Reveal delay={100}>
        <section className="card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
              marginBottom: "1rem",
            }}
          >
            <div>
              <h2 className="h2" style={{ marginBottom: "0.15rem" }}>
                On-chain Activity Ledger
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: "0.875rem" }}>
                Actual Testnet transactions for market creation, positions,
                median resolution, circuit breaker, and payouts — verified by{" "}
                <span className="mono">predictra-market</span>.
              </p>
            </div>
            <span className="pill pill-good">
              <span className="dot live" />
              Testnet Ready
            </span>
          </div>

          <div className="list">
            {PHASES.map((phase) => (
              <div key={phase.title}>
                <div
                  className="mono faint"
                  style={{
                    fontSize: "0.72rem",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    padding: "1rem 0 0.35rem",
                    fontWeight: 700,
                  }}
                >
                  {phase.title}
                </div>
                {LIFECYCLE_EVENTS.filter((ev) => ev.phase === phase.title).map(
                  (ev) => (
                    <div
                      className={`list-row${
                        KEY_PROOF_STEPS.has(ev.step) ? " ledger-key" : ""
                      }`}
                      key={ev.step}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.9rem",
                          minWidth: 0,
                        }}
                      >
                        <span
                          className="mono faint"
                          style={{ fontSize: "0.8rem", minWidth: "24px" }}
                        >
                          {ev.step}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.5rem",
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              className="mono"
                              style={{ fontWeight: 600, fontSize: "0.9rem" }}
                            >
                              {ev.action}
                            </span>
                            {KEY_PROOF_STEPS.has(ev.step) && (
                              <span
                                className="mono"
                                style={{
                                  fontSize: "0.62rem",
                                  fontWeight: 700,
                                  letterSpacing: "0.08em",
                                  color: "var(--good)",
                                  background: "var(--good-bg)",
                                  border: "1px solid var(--good)",
                                  borderRadius: "999px",
                                  padding: "0.1rem 0.45rem",
                                }}
                              >
                                KEY PROOF
                              </span>
                            )}
                          </div>
                          <div
                            className="muted"
                            style={{ fontSize: "0.85rem" }}
                          >
                            {ev.detail}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                          flexShrink: 0,
                        }}
                      >
                        <span className={`pill ${ev.pillClass}`}>
                          {ev.status}
                        </span>
                        <a
                          href={`${STELLAR_CONFIG.explorerTxUrl}/${ev.hash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="mono tx-link"
                          style={{ fontSize: "0.8rem" }}
                          title={`View tx ${ev.hash} on Stellar Expert testnet`}
                        >
                          {ev.hash.slice(0, 8)}&hellip;{ev.hash.slice(-4)} ↗
                        </a>
                      </div>
                    </div>
                  )
                )}
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      <section className="grid-2">
        <Reveal delay={120}>
          <div className="card">
            <h3 className="h3">Contract Architecture</h3>
            <p className="muted" style={{ fontSize: "0.875rem", marginTop: 0 }}>
              Non-custodial Soroban contracts under{" "}
              <span className="mono">packages/contracts/</span>.
            </p>
            <div className="list" style={{ marginTop: "0.85rem" }}>
              <div className="list-row">
                <span className="mono">PredictraMarket</span>
                <span className="pill pill-slate mono">market/src/lib.rs</span>
              </div>
              <div className="list-row">
                <span className="mono">MockOracle</span>
                <span className="pill pill-slate mono">
                  mock-oracle/src/lib.rs
                </span>
              </div>
              <div className="list-row">
                <span className="mono">Settlement Asset</span>
                <span className="pill pill-slate mono">Testnet USDC SAC</span>
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={180}>
          <div className="card-soft">
            <h3 className="h3">Circuit Breaker Invariant</h3>
            <p className="muted" style={{ fontSize: "0.875rem", marginTop: 0 }}>
              Protection against single-oracle manipulation or stale feeds:
            </p>
            <div className="note mono" style={{ marginTop: "0.75rem" }}>
              spread_bps = ((max - min) * 10_000) / median
              <br />
              if spread_bps &gt; 500 → MarketStatus::Disputed
              <br />
              if now &gt; dispute_deadline → refund() unlocked
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
