"use client";

import { Reveal } from "@/components/Reveal";

const RULES = [
  {
    n: "01",
    title: "Never settles on one voice",
    body: "Resolution uses the median of three independent feeds. A single deviating oracle can never decide a payout.",
    test: "test_median_and_spread_helpers",
  },
  {
    n: "02",
    title: "Never pays on a deviated price",
    body: "If any feed strays beyond the declared 500 bps tolerance at settlement time, the breaker trips before a payout can move.",
    test: "test_circuit_breaker_trips_on_deviation",
  },
  {
    n: "03",
    title: "Never invents a winning side",
    body: "The outcome must clear the strike the market was created with. A median below strike pays NO, whatever the crowd expected.",
    test: "test_no_outcome_wins_when_median_below_strike",
  },
  {
    n: "04",
    title: "Never blocks a rightful claim",
    body: "Once the median holds inside tolerance, the market resolves and winners claim their pool share — nobody can re-litigate it.",
    test: "test_consensus_recovers_after_dispute",
  },
  {
    n: "05",
    title: "Never keeps stranded funds",
    body: "If oracles never reach consensus before the dispute deadline, the contract refunds every participant in full.",
    test: "test_refund_after_dispute_timeout",
  },
  {
    n: "06",
    title: "Never accepts a sloppy market",
    body: "Creation validates strike, deadline, and feed set up front — a malformed market cannot exist to be exploited later.",
    test: "test_create_market_validation",
  },
];

export function ChainRules() {
  return (
    <section className="rules" aria-label="Contract rules">
      <Reveal>
        <div className="cmp-head">
          <h2 className="h1" style={{ fontSize: "clamp(1.9rem, 4vw, 3rem)" }}>
            Six rules the chain enforces.
            <br />
            Each one has a test that tries to break it.
          </h2>
          <p className="lead">
            Predictra can&apos;t break these, a market runner can&apos;t, and
            neither can our own servers. Every rule maps to a unit test in the
            contract crate.
          </p>
        </div>
      </Reveal>

      <div className="rules-grid">
        {RULES.map((r) => (
          <div key={r.n} className="rules-cell">
            <div className="rules-row">
              <span className="rules-num mono">{r.n}</span>
              <div>
                <div className="rules-title">{r.title}</div>
                <p className="rules-body">{r.body}</p>
                <a
                  href="https://github.com/dhnnnn/predictra/blob/main/packages/contracts/market/src/lib.rs"
                  target="_blank"
                  rel="noreferrer"
                  className="rules-test mono"
                >
                  {r.test}
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "2rem" }}>
        <a href="/proof" className="btn">
          Read the resolution proof
        </a>
        <a
          href="https://github.com/dhnnnn/predictra/tree/main/packages/contracts/market"
          target="_blank"
          rel="noreferrer"
          className="btn"
        >
          See the contract source
        </a>
      </div>
    </section>
  );
}
