"use client";

import { useMemo, useState } from "react";

/**
 * Interactive median explainer for the Proof page — the hero of the
 * page's first screen.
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
// Threshold math: prices 99/100/(102+d) → median 100,
// spread_bps = 300 + 100·d → trips (>500) at d = 3, boundary at d = 2.
const MAX_DRIFT = 4;
const DRIFT_AT_THRESHOLD = 2;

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

  const thresholdPct =
    (DRIFT_AT_THRESHOLD / MAX_DRIFT) * 100;

  return (
    <section
      className={`card mx-panel${tripped ? " mx-panel-trip" : ""}`}
      style={{ borderColor: tripped ? "var(--bad)" : undefined }}
    >
      <p className="eyebrow">Why the median?</p>
      <h2 className="h2" style={{ marginBottom: "0.35rem" }}>
        A 10-second example
      </h2>
      <p className="muted" style={{ fontSize: "0.9rem", maxWidth: "62ch" }}>
        Every hedging market settles on the{" "}
        <strong>middle of three oracle feeds</strong> — never on any single
        one. Push the third feed out of line and watch what happens.{" "}
        <span className="mono" style={{ fontSize: "0.78rem" }}>
          (Illustrative example, not live market data.)
        </span>
      </p>

      {tripped && (
        <div className="mx-banner" role="status">
          ⚡ BREAKER TRIPPED — SETTLEMENT PAUSED
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(8.5rem, 1fr))",
          gap: "0.6rem",
          margin: "1.1rem 0 0.35rem",
        }}
      >
        {FEEDS.map((f, i) => (
          <div
            key={f.name}
            className={`mx-feed${i === 2 && tripped ? " mx-feed-dev" : ""}`}
          >
            <div
              className="muted"
              style={{ fontSize: "0.72rem", letterSpacing: "0.07em" }}
            >
              {f.name.toUpperCase()}
            </div>
            <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 600 }}>
              {prices[i]}
            </div>
            {i === 2 && drift > 0 && (
              <div
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 600,
                  color: tripped ? "var(--bad)" : "var(--warn)",
                }}
              >
                DEVIATED +{drift}
              </div>
            )}
          </div>
        ))}
        <div className="mx-feed mx-feed-median">
          <div
            style={{
              fontSize: "0.72rem",
              letterSpacing: "0.07em",
              fontWeight: 700,
              color: "var(--good)",
            }}
          >
            MEDIAN
          </div>
          <div className="mono" style={{ fontSize: "1.45rem", fontWeight: 700 }}>
            {median}
          </div>
          <div
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              color: "var(--good)",
            }}
          >
            SETTLES HERE
          </div>
        </div>
      </div>

      <div style={{ margin: "0.9rem 0 0.4rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "0.25rem",
          }}
        >
          <label
            htmlFor="median-drift"
            className="mono"
            style={{ fontSize: "0.75rem", letterSpacing: "0.05em" }}
          >
            CHAINLINK FEED: {drift === 0 ? "CONSENSUS" : `DEVIATED +${drift}`}
          </label>
          <span className="mono muted" style={{ fontSize: "0.75rem" }}>
            drag to manipulate →
          </span>
        </div>
        <div className="mx-track-wrap">
          <input
            id="median-drift"
            type="range"
            min={0}
            max={MAX_DRIFT}
            step={1}
            value={drift}
            onChange={(e) => setDrift(Number(e.target.value))}
            className={`mx-slider${tripped ? " mx-slider-trip" : ""}`}
            aria-valuetext={
              tripped
                ? `Chainlink deviated by ${drift}, circuit breaker tripped`
                : `Chainlink deviated by ${drift}, spread within tolerance`
            }
          />
          <span
            className="mx-tick"
            style={{ left: `${thresholdPct}%` }}
            aria-hidden="true"
          />
          <span
            className="mono mx-tick-label"
            style={{ left: `${thresholdPct}%` }}
            aria-hidden="true"
          >
            500 bps limit
          </span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "0.3rem",
          }}
        >
          <span className="mono muted" style={{ fontSize: "0.7rem" }}>
            consensus
          </span>
          <span className="mono muted" style={{ fontSize: "0.7rem" }}>
            far from consensus
          </span>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          flexWrap: "wrap",
          alignItems: "center",
          marginTop: "0.9rem",
        }}
      >
        <span
          className={`mono mx-status${tripped ? " mx-status-trip" : ""}`}
        >
          {tripped
            ? "CIRCUIT BREAKER TRIPS"
            : "SPREAD INSIDE TOLERANCE"}{" "}
          · spread {spreadBps} bps vs 500 bps limit
        </span>
      </div>

      <p className="muted" style={{ fontSize: "0.9rem", marginTop: "0.9rem" }}>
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
