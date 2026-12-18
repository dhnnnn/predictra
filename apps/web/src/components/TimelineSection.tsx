"use client";

import { useEffect, useState } from "react";
import { Reveal } from "@/components/Reveal";

interface Step {
  title: string;
  line: string;
  say: string;
  event: string;
  stamp: { text: string; sub?: string; tone: "good" | "warn" | "bad" | "slate" } | null;
  foot: string;
}

/** Market #1 on Stellar Testnet, step by step. Auto-advances, receipt grows line by line. */
const STEPS: Step[] = [
  {
    title: "A market opens",
    line: "Strike, feeds, tolerance — fixed up front.",
    say: "Creating the market writes everything into the contract: the strike, the three oracle feeds, and the 500 bps tolerance. Nothing about settlement can be changed later, not even by the deployer.",
    event: "created · hedging market",
    stamp: { text: "Open", tone: "good", sub: "strike $0.15 · 3 feeds" },
    foot: "Funded with Testnet USDC",
  },
  {
    title: "You buy a side",
    line: "USDC into the parimutuel pool.",
    say: "Buying YES or NO is one USDC transfer into the pool. Your odds come from the ratio of the pool — set by other traders, not by a bookmaker — and the contract, not an exchange, holds the money.",
    event: "buy_position(YES · Testnet USDC)",
    stamp: { text: "Taken", tone: "good" },
    foot: "Pool: parimutuel USDC",
  },
  {
    title: "Oracle reads once",
    line: "One feed deviated. Breaker ready.",
    say: "At settlement, the contract reads all three feeds. Chainlink reported $0.26 against a $0.15 strike. On a single-oracle market, this would be the settlement — here, it's just one voice out of three.",
    event: "Chainlink: $0.26",
    stamp: null,
    foot: "Median so far: $0.165",
  },
  {
    title: "Breaker trips",
    line: "Spread 5,757 bps > 500 bps. Paused.",
    say: "The contract measured the spread between feeds itself and refused to settle while it exceeds tolerance. The market enters Disputed status: no payouts can move, and the deployer can't override the pause.",
    event: "CircuitBreaker(5,757 bps)",
    stamp: { text: "Paused", tone: "warn", sub: "spread exceeds 500 bps" },
    foot: "Dispute window opens",
  },
  {
    title: "Median holds",
    line: "Two feeds still agree. Resolution proceeds.",
    say: "Reflector and RedStone never moved. The contract settles on the median of the declared feeds — the outlier is isolated, and the resolution carries the spread it was settled at, on chain.",
    event: "median($0.165) · 121 bps",
    stamp: { text: "Recovered", tone: "good", sub: "consensus restored" },
    foot: "Outcome: YES",
  },
  {
    title: "Winners claim",
    line: "Payout enforced by Soroban, nothing manual.",
    say: "Winners claim their share of the pool directly from the contract. Open the resolution on Stellar Expert: the median, the spread, and the outcome are all in the transaction itself. This is what enforced settlement looks like.",
    event: "claim() → proportional payout",
    stamp: { text: "Settled", tone: "good", sub: "enforced on chain" },
    foot: "Back to normal",
  },
];

const DUR = 6000;

export function TimelineSection() {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => setI((n) => (n + 1) % STEPS.length), DUR);
    return () => clearTimeout(t);
  }, [i, auto]);

  const s = STEPS[i];
  const pick = (n: number) => {
    setAuto(false);
    setI(n);
  };

  return (
    <div className="life">
      <div className="stack-lg">
        <div
          className="life-steps"
          role="tablist"
          aria-label="A market, step by step"
          style={{ ["--dur" as string]: `${DUR}ms` }}
        >
          {STEPS.map((st, n) => (
            <button key={st.title} role="tab" aria-selected={n === i} onClick={() => pick(n)}>
              <span className="n">{n + 1}</span>
              <span className="t">
                <b>{st.title}</b>
                <span>{st.line}</span>
              </span>
              {auto ? <span className="prog"><i key={`${i}-${n}`} /></span> : null}
            </button>
          ))}
        </div>
        <a className="btn btn-primary lg" href="/markets/17wdrqp" style={{ alignSelf: "flex-start" }}>
          Open the live market →
        </a>
      </div>

      <div className="stage" role="tabpanel" aria-live="polite">
        <div className="row between">
          <span className="small muted">Step {i + 1} of {STEPS.length}</span>
          <span className="tiny muted">contract logic, Stellar testnet</span>
        </div>
        <div className="receipt wide" key={`r-${i}`}>
          <div className="rc-h">Resolution order · walkthrough</div>
          <div className="rc-s">XLM / USD · strike $0.15 · max spread 500 bps</div>
          <hr />
          {STEPS.slice(0, i + 1).map((st, n) => (
            <div key={st.title} className={`rc-l${n === i ? " new" : ""}`}>
              <span>{String(n + 1).padStart(2, "0")} {st.title}</span>
              <span className="rc-ev">{st.event}</span>
            </div>
          ))}
          {STEPS.slice(i + 1).map((st, n) => (
            <div key={st.title} className="rc-l ghost">
              <span>{String(i + n + 2).padStart(2, "0")} ·····</span>
              <span />
            </div>
          ))}
          <hr />
          <div className="rc-l">
            <span>{s.foot}</span>
            <span>recorded on-chain</span>
          </div>
          {s.stamp ? (
            <span key={`st-${i}`} className={`ink-stamp ${s.stamp.tone} stamp-in`}>
              {s.stamp.text}
              {s.stamp.sub ? <small>{s.stamp.sub}</small> : null}
            </span>
          ) : null}
        </div>
        <p className="say fade-up" key={`say-${i}`}>{s.say}</p>
        <a
          className={`chain${i === 3 ? " bad" : ""}`}
          href="/proof"
          style={{ color: "inherit", textDecoration: "none" }}
        >
          <span>On chain: <code>{s.event}</code></span>
          <span>Proof ledger ↗</span>
        </a>
      </div>
    </div>
  );
}

export function TimelineHead() {
  return (
    <Reveal>
      <div className="section-head">
        <h2 className="h1">One real market, start to finish.</h2>
        <p>
          Six steps of a price market on Stellar Testnet. Each line maps to a
          contract call; the Proof ledger links the real testnet transactions
          behind the settlement flow.
        </p>
      </div>
    </Reveal>
  );
}
