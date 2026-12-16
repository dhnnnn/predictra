"use client";

import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/Reveal";

const STEPS = [
  {
    n: 1,
    title: "A market opens",
    sub: "Strike, feeds, tolerance — fixed up front.",
  },
  {
    n: 2,
    title: "You buy a side",
    sub: "USDC into the parimutuel pool. No gas guessing.",
  },
  {
    n: 3,
    title: "Oracle reads once",
    sub: "One feed deviated. Breaker ready.",
  },
  {
    n: 4,
    title: "Breaker trips",
    sub: "Spread 14,994 bps > 500 bps. Paused.",
  },
  {
    n: 5,
    title: "Median holds",
    sub: "Two feeds still agree. Resolution proceeds.",
  },
  {
    n: 6,
    title: "Winners claim",
    sub: "Payout enforced by Soroban, nothing manual.",
  },
];

const RECEIPTS: Array<{
  step: number;
  lines: Array<[string, string]>;
  stamp?: string;
  stampSub?: string;
}> = [
  {
    step: 1,
    lines: [
      ["01 A market opens", "created"],
      ["02 You buy a side", "·····"],
      ["03 Oracle reads once", "·····"],
      ["04 Breaker trips", "·····"],
      ["05 Median holds", "·····"],
      ["06 Winners claim", "·····"],
    ],
  },
  {
    step: 2,
    lines: [
      ["01 A market opens", "created · market #1"],
      ["02 You buy a side", "buy_position(YES, 25 USDC)"],
      ["03 Oracle reads once", "·····"],
      ["04 Breaker trips", "·····"],
      ["05 Median holds", "·····"],
      ["06 Winners claim", "·····"],
    ],
  },
  {
    step: 3,
    lines: [
      ["01 A market opens", "created · market #1"],
      ["02 You buy a side", "buy_position(YES, 25 USDC)"],
      ["03 Oracle reads once", "Chainlink: $0.26"],
      ["04 Breaker trips", "·····"],
      ["05 Median holds", "·····"],
      ["06 Winners claim", "·····"],
    ],
  },
  {
    step: 4,
    lines: [
      ["01 A market opens", "created · market #1"],
      ["02 You buy a side", "buy_position(YES, 25 USDC)"],
      ["03 Oracle reads once", "Chainlink: $0.26"],
      ["04 Breaker trips", "CircuitBreaker(14,994 bps)"],
      ["05 Median holds", "·····"],
      ["06 Winners claim", "·····"],
    ],
    stamp: "PAUSED",
    stampSub: "spread exceeds 500 bps",
  },
  {
    step: 5,
    lines: [
      ["01 A market opens", "created · market #1"],
      ["02 You buy a side", "buy_position(YES, 25 USDC)"],
      ["03 Oracle reads once", "Chainlink: $0.26"],
      ["04 Breaker trips", "CircuitBreaker(14,994 bps)"],
      ["05 Median holds", "median($0.165) · 121 bps"],
      ["06 Winners claim", "·····"],
    ],
    stamp: "RECOVERED",
    stampSub: "consensus restored",
  },
  {
    step: 6,
    lines: [
      ["01 A market opens", "created · market #1"],
      ["02 You buy a side", "buy_position(YES, 25 USDC)"],
      ["03 Oracle reads once", "Chainlink: $0.26"],
      ["04 Breaker trips", "CircuitBreaker(14,994 bps)"],
      ["05 Median holds", "median($0.165) · 121 bps"],
      ["06 Winners claim", "claim() → 47.2 USDC"],
    ],
    stamp: "SETTLED",
    stampSub: "enforced on chain",
  },
];

export function TimelineSection() {
  const stepRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const recompute = () => {
      const viewportCenter = window.innerHeight / 2;
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      stepRefs.current.forEach((el, i) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const dist = Math.abs(rect.top + rect.height / 2 - viewportCenter);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      });
      setActive(bestIdx);
    };
    recompute();
    window.addEventListener("scroll", recompute, { passive: true });
    window.addEventListener("resize", recompute);
    return () => {
      window.removeEventListener("scroll", recompute);
      window.removeEventListener("resize", recompute);
    };
  }, []);

  const receipt = RECEIPTS[active];

  return (
    <section className="tl" aria-label="Market lifecycle">
      <Reveal>
        <div className="cmp-head">
          <h2 className="h1" style={{ fontSize: "clamp(1.9rem, 4vw, 3rem)" }}>
            One real market,
            <br />
            start to finish.
          </h2>
          <p className="lead">
            Six steps of market #1 on Stellar Testnet. Every line on the
            receipt is a contract call you can open, including the resolution
            the breaker refused.
          </p>
        </div>
      </Reveal>

      <div className="tl-grid">
        <div className="tl-steps">
          {STEPS.map((s, i) => (
            <div
              key={s.n}
              ref={(el) => {
                stepRefs.current[i] = el;
              }}
              className={`tl-step ${i === active ? "is-active" : ""}`}
            >
              <span className="tl-num mono">{s.n}</span>
              <div>
                <div className="tl-title">{s.title}</div>
                <div className="tl-sub">{s.sub}</div>
              </div>
            </div>
          ))}
          <a href="/markets/1" className="btn btn-primary tl-cta">
            Run all six yourself →
          </a>
        </div>

        <div className="tl-right">
          <div className="tl-meta mono">
            <span>Step {active + 1} of {STEPS.length}</span>
            <span className="faint">real, on Stellar testnet</span>
          </div>
          <div className="tl-receipt-wrap">
            {RECEIPTS.map((r, i) => (
              <div
                key={r.step}
                className={`tl-receipt ${i === active ? "is-active" : ""}`}
                aria-hidden={i !== active}
              >
                <div className="receipt">
                  <h3>RESOLUTION ORDER · MARKET #1</h3>
                  <div className="receipt-sub">
                    XLM / USD · strike $0.15 · max spread 500 bps
                  </div>
                  {r.lines.map(([l, v]) => (
                    <div
                      key={l}
                      className="receipt-row"
                      style={{ fontSize: "0.8rem" }}
                    >
                      <span className={l.startsWith("··") ? "faint" : ""}>
                        {l}
                      </span>
                      <span className={v === "·····" ? "faint" : ""}>{v}</span>
                    </div>
                  ))}
                  <div className="receipt-sep" />
                  <div className="receipt-row">
                    <span>Back to normal</span>
                    <span>0x4b62…a108</span>
                  </div>
                  {r.stamp && (
                    <div className="stamp-signed" style={{ position: "static", display: "inline-block", marginTop: "0.9rem" }}>
                      {r.stamp}
                      <br />
                      <span style={{ fontWeight: 500, textTransform: "none", letterSpacing: 0 }}>
                        {r.stampSub}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <p className="tl-explain">
            {active <= 1
              ? "Positions are plain USDC entries in a parimutuel pool — the contract, not a bookmaker, holds the money."
              : active === 2
                ? "The deviating feed reported $0.26 against a $0.15 strike. On a single-oracle market, this would be the settlement."
                : active === 3
                  ? "The contract measured the spread itself and refused to settle. Nobody — not even the deployer — can override the pause."
                  : active === 4
                    ? "Two of three feeds still agreed. The median never moved; only the outlier was isolated."
                    : "Winners claim their share of the pool directly from the contract. The resolution is verifiable on Stellar Expert."}
          </p>
          <div className="note tl-note mono">
            On chain: {receipt.lines[active][1] !== "·····" ? receipt.lines[active][1] : "pending"}
          </div>
        </div>
      </div>
    </section>
  );
}
