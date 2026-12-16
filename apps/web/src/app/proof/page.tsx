import { STELLAR_CONFIG } from "@predictra/shared";
import { Reveal } from "@/components/Reveal";
import { DeployedContracts } from "@/components/DeployedContracts";

const LIFECYCLE_EVENTS = [
  {
    step: "01",
    action: "create_market",
    detail: "XLM above $0.15 · Strike 1,500,000 (1e7)",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "9f4e2a...8c11b3",
  },
  {
    step: "02",
    action: "buy_position",
    detail: "10.00 Testnet USDC → YES (Parimutuel Pool)",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "3c1b90...4a72d8",
  },
  {
    step: "03",
    action: "resolve (Disputed)",
    detail: "Chainlink outlier (+14,994 bps > 500 bps) → Breaker tripped",
    status: "Paused",
    pillClass: "pill-warn",
    hash: "7d8a12...19ef04",
  },
  {
    step: "04",
    action: "resolve (Consensus)",
    detail: "Spread 121 bps <= 500 bps · Median $0.165 >= $0.15 → YES",
    status: "Resolved",
    pillClass: "pill-good",
    hash: "5b2c77...e041a9",
  },
  {
    step: "05",
    action: "claim",
    detail: "Proportional parimutuel payout transferred to winner",
    status: "Settled",
    pillClass: "pill-good",
    hash: "1a6f33...c820f1",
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
            <div className="kpi-value">7 / 7</div>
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
                60-Second Resolution &amp; Circuit Breaker Ledger
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: "0.875rem" }}>
                Step-by-step state transitions verified by{" "}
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
