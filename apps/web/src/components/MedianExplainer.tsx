"use client";

import { useMemo, useState } from "react";

/**
 * Interactive median explainer for the Proof page.
 *
 * Answers the first-time-reader question "why take the middle price?"
 * before they scroll into the tx ledger. All prices are illustrative
 * round numbers — clearly labeled as such — but the arithmetic is the
 * exact contract logic: spread_bps = ((max - min) * 10_000) / median,
 * breaker trips when spread_bps > 500 (5%).
 */

const FEEDS = [
  { name: "Reflector", base: 99 },
  { name: "RedStone", base: 100 },
  { name: "Chainlink", base: 102 },
] as const;

// How far the manipulated feed (Chainlink) drifts from 102.
// 0 = consensus case (99/100/102); +4 = 106, the breaker case.
const MAX_DRIFT = 4;

function medianOf(a: number, b: number, c: number): number {
  return Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
}

export function MedianExplainer() {
  const [drift, setDrift] = useState(0);

  const { prices, median, spreadBps, tripped } = useMemo(() => {
    const prices = FEEDS.map((f, i) =>
      i === 2 ? f.base + drift : f.base
    );
    const median = medianOf(prices[0], prices[1], prices[2]);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    // Same formula as packages/shared/src/oracle.ts computeSpreadBps.
    const spreadBps = Math.round(((max - min) * 10_000) / median);
    return { prices, median, spreadBps, tripped: spreadBps > 500 };
  }, [drift]);

  return (
    <section className="card-soft">
      <p className="eyebrow">Why the median?</p>
      <h3 className="h3" style={{ marginTop: "0.25rem" }}>
        A 10-second example
      </h3>
      <p className="muted" style={{ fontSize: "0.875rem", maxWidth: "60ch" }}>
        Every hedging market settles on the{" "}
        <strong>middle of three oracle feeds</strong> — never on any single
        one. Push the third feed out of line and watch what happens.{" "}
        <span className="mono" style={{ fontSize: "0.8rem" }}>
          (Illustrative example, not live market data.)
        </span>
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(9rem, 1fr))",
          gap: "0.6rem",
          margin: "1.1rem 0 0.9rem",
        }}
      >
        {FEEDS.map((f, i) => (
          <div
            key={f.name}
            style={{
              border: "1px solid var(--line)",
              borderRadius: "0.6rem",
              padding: "0.6rem 0.75rem",
              textAlign: "center",
            }}
          >
            <div
              className="muted"
              style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}
            >
              {f.name.toUpperCase()}
            </div>
            <div className="mono" style={{ fontSize: "1.35rem", fontWeight: 600 }}>
              {prices[i]}
            </div>
            {i === 2 && drift > 0 && (
              <div style={{ fontSize: "0.7rem", color: "var(--warn)" }}>
                +{drift} manipulated
              </div>
            )}
          </div>
        ))}
        <div
          style={{
            border: "1px solid var(--line)",
            borderRadius: "0.6rem",
            padding: "0.6rem 0.75rem",
            textAlign: "center",
            background: "var(--card-2, #f2f0ea)",
          }}
        >
          <div
            className="muted"
            style={{ fontSize: "0.72rem", letterSpacing: "0.06em" }}
          >
            MEDIAN
          </div>
          <div className="mono" style={{ fontSize: "1.35rem", fontWeight: 600 }}>
            {median}
          </div>
          <div style={{ fontSize: "0.7rem" }} className="muted">
            settles here
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.75rem",
          flexWrap: "wrap",
          marginBottom: "0.9rem",
        }}
      >
        <label
          htmlFor="median-drift"
          className="muted"
          style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}
        >
          Manipulate Chainlink feed:
        </label>
        <input
          id="median-drift"
          type="range"
          min={0}
          max={MAX_DRIFT}
          step={1}
          value={drift}
          onChange={(e) => setDrift(Number(e.target.value))}
          style={{ flex: 1, minWidth: "10rem", accentColor: "var(--good, #13854f)" }}
        />
        <span className="mono" style={{ fontSize: "0.8rem" }}>
          {drift === 0 ? "consensus" : `+${drift}`}
        </span>
      </div>

      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <span
          className={`pill ${tripped ? "pill-warn" : "pill-good"}`}
        >
          <span className={`dot ${tripped ? "dead" : "live"}`} />
          {tripped ? "Circuit breaker trips" : "Spread inside tolerance"}
        </span>
        <span className="mono muted" style={{ fontSize: "0.8rem" }}>
          spread {spreadBps} bps vs 500 bps limit
        </span>
      </div>

      <p className="muted" style={{ fontSize: "0.85rem", marginTop: "0.9rem" }}>
        {tripped ? (
          <>
            The median is still <strong>{median}</strong> — but a{" "}
            {(spreadBps / 100).toFixed(0)}% spread crosses the 500&nbsp;bps
            (5%) limit. The circuit breaker{" "}
            <strong>pauses resolution and buying</strong>; if the feeds never
            agree again, every stake is{" "}
            <strong>refundable in full</strong> on-chain. Nobody gets paid on
            a broken price.
          </>
        ) : (
          <>
            Feeds agree — the market settles at the middle price,{" "}
            <strong>{median}</strong>, not the average and not the loudest
            feed. A single outlier <em>cannot</em> move the outcome.
          </>
        )}
      </p>
    </section>
  );
}
