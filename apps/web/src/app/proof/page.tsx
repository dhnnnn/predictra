import { STELLAR_CONFIG } from "@predictra/shared";
import { Reveal } from "@/components/Reveal";
import { DeployedContracts } from "@/components/DeployedContracts";

const LIFECYCLE_EVENTS = [
  {
    step: "01",
    action: "create_market",
    detail: "XLM · strike $0.15 · hedging market #1 opened",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "57c779abe59fe13a658aaf13e76064dd966fa1844bae2e6940a99b848e022a12",
  },
  {
    step: "02",
    action: "create_market",
    detail: "EUR/USD · strike 1.17 · FX hedging market #3",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "7501e2d7b60fdfad39b9b2017736b7d80589f2766f60c18a736822de911c333d",
  },
  {
    step: "03",
    action: "create_market",
    detail: "XAU/USD · strike $4,250 · commodity hedging market #4",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "5aec284caf8e7412c700cf0899b2e3859f2460995cef84148638182384450273",
  },
  {
    step: "04",
    action: "buy_position",
    detail: "YES position funded with Testnet USDC (market #1)",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "dc1fee49401b0e4c784c27c4a5b15bf744524b682cecd33fc729abfa6f9e812c",
  },
  {
    step: "05",
    action: "create_event_market",
    detail: "Community event #12 opened by its creator",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "f6e6a2b37d2839520c4bd20f43b4d696a3e3d1e8962ee5b1e820e0478e48711b",
  },
  {
    step: "06",
    action: "sell_event_position",
    detail: "Exit anytime: community-event YES stake sold at par",
    status: "Exited",
    pillClass: "pill-slate",
    hash: "edb2b169a3510d19896ff1ed41cc9e59ab0a94ec9ade0ca6483c79da7092a55f",
  },
  {
    step: "07",
    action: "create_market",
    detail: "XLM · strike $0.15 · settlement-proof market #5",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "3ef48ba22eff04924497530cd92c7a2b7d1521b51c19d028369e43901958e31a",
  },
  {
    step: "08",
    action: "buy_position",
    detail: "5.00 Testnet USDC → YES (market #5)",
    status: "Confirmed",
    pillClass: "pill-good",
    hash: "6bffe30741d03e4fde89a087df4d9d3aafc0358dff56364d593eb3f2e38454ba",
  },
  {
    step: "09",
    action: "resolve (consensus)",
    detail: "Median $0.165 ≥ $0.15 · spread 0 bps → YES (market #5)",
    status: "Resolved",
    pillClass: "pill-good",
    hash: "276e5b3fee63332c13e325af943c210d577177e81f5a4852d042a14ea5140ac1",
  },
  {
    step: "10",
    action: "claim",
    detail: "5.00 USDC principal returned · payout enforced on-chain",
    status: "Settled",
    pillClass: "pill-good",
    hash: "a018673f23a93050ccf61817012713f3407fa4b5a3ae86c88e2782fb53613682",
  },
  {
    step: "11",
    action: "resolve (Disputed)",
    detail: "Spread 5,757 bps > 500 bps → circuit breaker tripped (market #6)",
    status: "Paused",
    pillClass: "pill-warn",
    hash: "e5fbc55be5580761d82a15e937f967d7728723bf8c2f649526adfedd5aa44ff2",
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
