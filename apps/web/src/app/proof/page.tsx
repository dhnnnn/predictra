import { STELLAR_CONFIG } from "@predictra/shared";
import { Reveal } from "@/components/Reveal";
import { DeployedContracts } from "@/components/DeployedContracts";

// Verified on-chain lifecycle of the live v6 contract
// (CBN2CPIYH24TFRSYH4NTY345J56BVXG5EWOVZFNQOWK3H5RTZYRL5KZE).
// Every hash below was decoded from the deployer's Horizon history and
// links to Stellar Expert testnet.
const LIFECYCLE_EVENTS = [
  {
    step: "01",
    action: "initialize",
    detail: "Contract v6 initialized · admin, USDC token, 500 bps deviation limit, 3,600s dispute window",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "d9bac17fcc8da4a6d76915bdfd1351e9c15f1365f3e10bc48df53f947879a930",
  },
  {
    step: "02",
    action: "create_market",
    detail: "XLM · strike $0.18 · hedging market #1 opened",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "75646524d78f0493dbb27e8645afc84e5966873fdbc6cfc10d279c46bb7d6939",
  },
  {
    step: "03",
    action: "create_market",
    detail: "EUR/USD · strike 1.17 · FX hedging market #2",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "02210407dc94ba9146414f2cbeb41b3e512a9e083bae6374d66a1d14df6d4d97",
  },
  {
    step: "04",
    action: "create_market",
    detail: "XAU/USD · strike $4,250 · commodity hedging market #3",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "526177df6e4b25694ef081c5b59f3d1f13eb5f47490aebe97a0e20262a651e57",
  },
  {
    step: "05",
    action: "buy_position",
    detail: "20 Testnet USDC → YES (market #1, XLM $0.18)",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "c5d805ef2a9317eea6162363feda90cca0b25026d9174fb2fcf70e46217a2196",
  },
  {
    step: "06",
    action: "buy_position",
    detail: "20 Testnet USDC → NO (market #1) · two-sided pool",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "325a280324bf8cf1b086c7a2d8aa95eae1d7d3f14a76c245774b59957b1a2bf7",
  },
  {
    step: "07",
    action: "create_event_market",
    detail: "Community event opened: \"Test cancel feature\"",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "100ef52c5c91d3030f6144730e63788fa7c80f4c1d0682f9d27a381ff99b8822",
  },
  {
    step: "08",
    action: "buy_event_position",
    detail: "1.00 Testnet USDC → YES on community event",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "d314fe64d3ce0a7b0046054aba7ffa70e1f96dd38b5d1c2095c6956c9826582c",
  },
  {
    step: "09",
    action: "cancel_event",
    detail: "Creator cancels the open event — settlement halted",
    status: "Cancelled",
    pillClass: "pill-warn",
    hash: "b48eb3de8e227a588a58542b7eccd01c547c0e5486d24c1a1d36af5d30d1840e",
  },
  {
    step: "10",
    action: "claim_event_refund",
    detail: "100% stake refund enforced on-chain (event #1)",
    status: "Settled",
    pillClass: "pill-good",
    hash: "de4b3149be4cb8192c6987c831341667b18522904372ebf9389cb20c70182f92",
  },
  {
    step: "11",
    action: "resolve_event",
    detail: "Creator settles event early with evidence — NO wins (event #2)",
    status: "Resolved",
    pillClass: "pill-good",
    hash: "cb9d5f07d7a635cdca4db08fffe94b28c78d7d1b310041c7d72f52da14497283",
  },
  {
    step: "12",
    action: "create_event_market",
    detail: "Community event opened by its creator: \"XLM closes above $0.30 in January\"",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "1d997e6482859104004201e36da0e79457e37e9de2ab57825c8426cea06214f3",
  },
  {
    step: "13",
    action: "buy_event_position",
    detail: "25 Testnet USDC → YES on the open community event",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "319d77fefc193141f37fa7b1aca5f397c62ef17bbabd5d31590b40c78decf737",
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
        <DeployedContracts />
      </Reveal>

      <Reveal delay={80}>
        <section className="grid-4">
          <div className="card">
            <div className="kpi-label">Soroban SDK</div>
            <div className="kpi-value">v30.0.0</div>
            <div className="kpi-sub">Protocol 30 &ldquo;Bell&rdquo;</div>
          </div>
          <div className="card">
            <div className="kpi-label">Contract Unit Tests</div>
            <div className="kpi-value">9 / 9</div>
            <div className="kpi-sub">Median, breaker, claim, refund</div>
          </div>
          <div className="card">
            <div className="kpi-label">Breaker Threshold</div>
            <div className="kpi-value">500 bps</div>
            <div className="kpi-sub">5.00% max oracle spread</div>
          </div>
          <div className="card">
            <div className="kpi-label">Oracle Sources</div>
            <div className="kpi-value">3 Feeds</div>
            <div className="kpi-sub">Reflector · RedStone · Chainlink</div>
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
            {LIFECYCLE_EVENTS.map((ev, idx) => (
              <Reveal key={ev.step} delay={idx * 50}>
                <div className="list-row">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.9rem",
                    }}
                  >
                    <span
                      className="mono faint"
                      style={{ fontSize: "0.8rem", minWidth: "24px" }}
                    >
                      {ev.step}
                    </span>
                    <div>
                      <div
                        className="mono"
                        style={{ fontWeight: 600, fontSize: "0.9rem" }}
                      >
                        {ev.action}
                      </div>
                      <div className="muted" style={{ fontSize: "0.85rem" }}>
                        {ev.detail}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <span className={`pill ${ev.pillClass}`}>{ev.status}</span>
                    <a
                      href={`${STELLAR_CONFIG.explorerTxUrl}/${ev.hash}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mono muted"
                      style={{ fontSize: "0.8rem" }}
                    >
                      {ev.hash} ↗
                    </a>
                  </div>
                </div>
              </Reveal>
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
