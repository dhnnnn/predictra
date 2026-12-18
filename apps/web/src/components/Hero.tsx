"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { ProtocolStats } from "@/lib/protocol-stats";
import { fmtNum } from "@/lib/format";

interface Msg {
  from: string;
  at: string;
  tone: "bad" | "good" | "warn";
  body: ReactNode;
}

/** Settlement day on your phone: two deviation alerts, then the median holds. Messages arrive one by one, then loop. */
const MSGS: Msg[] = [
  {
    from: "Oracle · Chainlink",
    at: "09:02",
    tone: "bad",
    body: (
      <>
        Reading <b>DEVIATED</b>: $0.26 vs median $0.165. Spread 5,757 bps
        exceeds 500 bps tolerance.
      </>
    ),
  },
  {
    from: "Circuit Breaker",
    at: "09:03",
    tone: "bad",
    body: (
      <>
        Market <b>PAUSED</b>: resolution halted, funds locked pending oracle
        consensus.
      </>
    ),
  },
  {
    from: "Predictra",
    at: "09:06",
    tone: "good",
    body: (
      <>
        Consensus restored (121 bps). Median $0.165 ≥ strike $0.15 →{" "}
        <b>YES wins</b>.{" "}
        <Link href="/proof">View the on-chain ledger ↗</Link>
      </>
    ),
  },
  {
    from: "Predictra · headsup",
    at: "21:40",
    tone: "warn",
    body: (
      <>
        Market settles tomorrow. Two of three feeds agree so far — top up your
        position before the resolution window closes.
      </>
    ),
  },
];

export function Hero({ stats }: { stats: ProtocolStats }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    const t = setTimeout(
      () => setN((v) => (v >= MSGS.length + 2 ? 0 : v + 1)),
      n === 0 ? 500 : n > MSGS.length ? 2600 : 1500,
    );
    return () => clearTimeout(t);
  }, [n]);

  return (
    <section className="hero3">
      <div className="hero3-grid">
        <div className="hero3-copy">
          <p className="hero3-kicker">
            Binary risk hedging · live on Stellar Testnet
          </p>
          <h1>Hedges that don&apos;t need a trusted feed.</h1>
          <p className="lead">
            Predictra is not an odds site. It settles binary markets on Stellar
            the way a hedge deserves: the contract reads three independent
            oracles — Reflector, RedStone, and Chainlink — pays on the median,
            pauses when they disagree, and refunds everyone if they never agree.
            No trusted feed, no manual settlement, no silent wrong payout.
          </p>
          <div className="row">
            <Link className="btn btn-primary lg" href="/markets">
              Browse markets →
            </Link>
            <Link className="btn lg" href="/proof">
              Inspect on-chain proof
            </Link>
          </div>
          <p className="hero3-meta">
            Two kinds of markets, one pool engine: oracle-settled hedging
            markets for price, FX, and commodity risk — resolved by the median
            of three oracles, with a circuit breaker if they disagree — and
            community events anyone can create, resolved by their creator with
            evidence.{" "}
            <Link href="/markets">See all markets ↗</Link>
          </p>
        </div>

        <div
          className="phone"
          aria-label="Messages on settlement day: two deviation alerts, then the median holds"
        >
          <div className="phone-notch" aria-hidden="true" />
          <div className="phone-day">Tuesday, settlement day</div>
          <div className="phone-msgs">
            {MSGS.map((m, i) => (
              <div
                key={i}
                className={`sms ${m.tone}${i < n ? " in" : ""}`}
                aria-hidden={i >= n}
              >
                <div className="sms-head">
                  <span>{m.from}</span>
                  <span>{m.at}</span>
                </div>
                <p>{m.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <dl className="ruled-stats" aria-label="Predictra on Stellar Testnet">
        <div>
          <dt>Live markets</dt>
          <dd>{fmtNum(stats.activeMarkets)}</dd>
        </div>
        <div>
          <dt>Oracle feeds per market</dt>
          <dd>3</dd>
        </div>
        <div>
          <dt>Breaker tolerance</dt>
          <dd>500 bps</dd>
        </div>
        <div>
          <dt>USDC pooled</dt>
          <dd>{fmtNum(stats.tvl)}</dd>
        </div>
      </dl>
    </section>
  );
}
