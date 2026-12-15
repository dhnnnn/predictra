"use client";

import { useState } from "react";
import Link from "next/link";
import {
  STELLAR_CONFIG,
  computeImpliedProbability,
  type MarketStatus,
  type OracleConsensus,
} from "@predictra/shared";
import {
  simulateOracleDeviation,
  type MarketWithProbability,
} from "@/lib/api";
import { Reveal } from "@/components/Reveal";

interface Props {
  initialMarket: MarketWithProbability;
  initialOracle: OracleConsensus;
}

export function MarketDetailClient({ initialMarket, initialOracle }: Props) {
  const [market, setMarket] = useState(initialMarket);
  const [oracle, setOracle] = useState(initialOracle);
  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [amount, setAmount] = useState("10");
  const [userPosition, setUserPosition] = useState({ yes: 0, no: 0, claimed: false });
  const [txNotice, setTxNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const prob = computeImpliedProbability(market.totalYes, market.totalNo);
  const totalPool = market.totalYes + market.totalNo;
  const parsedAmount = Math.max(0, Number(amount) || 0);

  const estPayout = (() => {
    if (parsedAmount <= 0) return 0;
    const newYes = market.totalYes + (side === "YES" ? parsedAmount : 0);
    const newNo = market.totalNo + (side === "NO" ? parsedAmount : 0);
    const winPool = side === "YES" ? newYes : newNo;
    return winPool > 0 ? (parsedAmount * (newYes + newNo)) / winPool : 0;
  })();

  const handleBuy = () => {
    if (parsedAmount <= 0 || market.status !== "Open") return;
    setMarket((prev) => ({
      ...prev,
      totalYes: prev.totalYes + (side === "YES" ? parsedAmount : 0),
      totalNo: prev.totalNo + (side === "NO" ? parsedAmount : 0),
    }));
    setUserPosition((prev) => ({
      ...prev,
      yes: prev.yes + (side === "YES" ? parsedAmount : 0),
      no: prev.no + (side === "NO" ? parsedAmount : 0),
    }));
    setTxNotice(
      `Bought ${parsedAmount} USDC ${side} position (demo pool updated).`
    );
  };

  const handleSimulateDeviation = async (multiplier: number) => {
    setBusy(true);
    try {
      const next = await simulateOracleDeviation(
        market.assetSymbol,
        multiplier
      );
      setOracle(next);
      if (next.breakerTripped) {
        setMarket((prev) => ({ ...prev, status: "Disputed" as MarketStatus }));
        setTxNotice(
          `Circuit Breaker tripped! Spread ${next.spreadBps} bps > 500 bps. Resolution paused.`
        );
      } else {
        setMarket((prev) => ({
          ...prev,
          status: prev.outcome !== null ? "Resolved" : "Open",
        }));
        setTxNotice(
          `Oracle consensus restored. Spread ${next.spreadBps} bps <= 500 bps.`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResolve = () => {
    if (oracle.breakerTripped) {
      setMarket((prev) => ({ ...prev, status: "Disputed" }));
      setTxNotice(
        `Resolution blocked by Circuit Breaker (spread ${oracle.spreadBps} bps).`
      );
      return;
    }
    const yesWins = oracle.medianPrice >= market.strikePrice;
    setMarket((prev) => ({
      ...prev,
      status: "Resolved",
      outcome: yesWins,
      resolvedPrice: oracle.medianPrice,
    }));
    setTxNotice(
      `Market resolved by median ($${oracle.medianPrice}) -> ${
        yesWins ? "YES" : "NO"
      } wins.`
    );
  };

  const handleClaim = () => {
    if (market.status !== "Resolved" || userPosition.claimed) return;
    setUserPosition((prev) => ({ ...prev, claimed: true }));
    setTxNotice("Payout claimed from parimutuel pool.");
  };

  const spreadPct = Math.min(100, (oracle.spreadBps / 1000) * 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <Reveal>
        <div>
          <Link
            href="/"
            className="muted mono"
            style={{ fontSize: "0.82rem", display: "inline-block", marginBottom: "0.75rem" }}
          >
            ← Back to Markets
          </Link>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
              flexWrap: "wrap",
              marginBottom: "0.6rem",
            }}
          >
            <span className="pill pill-slate mono">{market.category}</span>
            <span
              className={`pill ${
                market.status === "Disputed"
                  ? "pill-warn shake"
                  : market.status === "Resolved"
                  ? "pill-good"
                  : "pill-good"
              }`}
            >
              {market.status === "Open" && <span className="dot live" />}
              {market.status}
            </span>
          </div>
          <h1 className="h1" style={{ fontSize: "clamp(1.7rem, 3.5vw, 2.4rem)" }}>
            {market.title}
          </h1>
          <p className="muted mono" style={{ margin: 0, fontSize: "0.85rem" }}>
            Asset: {market.assetSymbol} · Strike: ${market.strikePrice.toLocaleString()} · Pool: {totalPool.toLocaleString()} USDC
          </p>
        </div>
      </Reveal>

      <div className="split">
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <Reveal delay={40}>
            <section className="card">
              <div
                className="kv mono"
                style={{ fontSize: "0.9rem", marginBottom: "0.55rem" }}
              >
                <span style={{ color: "var(--good)", fontWeight: 700 }}>
                  YES {prob.yesPct}% ({market.totalYes} USDC)
                </span>
                <span style={{ color: "var(--bad)", fontWeight: 700 }}>
                  NO {prob.noPct}% ({market.totalNo} USDC)
                </span>
              </div>
              <div className="prob-bar" style={{ height: "10px" }}>
                <div className="prob-yes" style={{ width: `${prob.yesPct}%` }} />
                <div className="prob-no" style={{ width: `${prob.noPct}%` }} />
              </div>
            </section>
          </Reveal>

          <Reveal delay={80}>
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
                  <h2 className="h2" style={{ marginBottom: "0.1rem" }}>
                    Oracle Guard Panel
                  </h2>
                  <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
                    Multi-oracle median &amp; automated circuit breaker
                  </p>
                </div>
                <span
                  className={`pill ${
                    oracle.breakerTripped ? "pill-warn shake" : "pill-good"
                  }`}
                >
                  <span className="dot live" />
                  {oracle.breakerTripped ? "Breaker Tripped" : "Consensus OK"}
                </span>
              </div>

              <div className="list">
                {oracle.readings.map((r) => {
                  const devBps =
                    oracle.medianPrice > 0
                      ? Math.round(
                          (Math.abs(r.price - oracle.medianPrice) /
                            oracle.medianPrice) *
                            10_000
                        )
                      : 0;
                  const isOutlier =
                    devBps > STELLAR_CONFIG.defaultMaxDeviationBps;

                  return (
                    <div key={r.source} className="list-row">
                      <span
                        className="mono"
                        style={{ textTransform: "capitalize", fontWeight: 600 }}
                      >
                        {r.source}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.75rem",
                        }}
                      >
                        <span className="mono" style={{ fontWeight: 600 }}>
                          ${r.price.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                        </span>
                        <span
                          className={`pill mono ${
                            isOutlier ? "pill-bad" : "pill-slate"
                          }`}
                        >
                          {devBps} bps
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                className="card-soft"
                style={{
                  marginTop: "1rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.6rem",
                }}
              >
                <div className="kv mono">
                  <span className="muted">Computed Median</span>
                  <strong>
                    $
                    {oracle.medianPrice.toLocaleString(undefined, {
                      maximumFractionDigits: 4,
                    })}
                  </strong>
                </div>
                <div className="kv mono">
                  <span className="muted">Spread (Max Tolerance: 500 bps)</span>
                  <strong
                    style={{
                      color: oracle.breakerTripped
                        ? "var(--warn)"
                        : "var(--good)",
                    }}
                  >
                    {oracle.spreadBps} bps
                  </strong>
                </div>
                <div className="prob-bar" style={{ height: "6px" }}>
                  <div
                    style={{
                      width: `${spreadPct}%`,
                      background: oracle.breakerTripped
                        ? "var(--warn)"
                        : "var(--good)",
                      transition: "width 400ms ease",
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "0.6rem",
                  flexWrap: "wrap",
                  marginTop: "1rem",
                }}
              >
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={busy}
                  onClick={() => handleSimulateDeviation(2.5)}
                >
                  Simulate Oracle Deviation (+150%)
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={() => handleSimulateDeviation(1)}
                >
                  Restore Consensus
                </button>
              </div>
            </section>
          </Reveal>
        </div>

        <Reveal delay={120}>
          <aside className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <h2 className="h2" style={{ marginBottom: "0.15rem" }}>
                Trade Position
              </h2>
              <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
                Parimutuel pool · Testnet USDC
              </p>
            </div>

            <div className="seg" style={{ width: "100%" }}>
              <button
                type="button"
                className={`seg-btn ${side === "YES" ? "active" : ""}`}
                style={{ flex: 1 }}
                onClick={() => setSide("YES")}
              >
                YES ({prob.yesPct}%)
              </button>
              <button
                type="button"
                className={`seg-btn ${side === "NO" ? "active" : ""}`}
                style={{ flex: 1 }}
                onClick={() => setSide("NO")}
              >
                NO ({prob.noPct}%)
              </button>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <span className="muted" style={{ fontSize: "0.82rem" }}>
                Amount (USDC)
              </span>
              <input
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mono"
                style={{
                  padding: "0.65rem 0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--line-strong)",
                  background: "var(--paper)",
                  fontSize: "0.95rem",
                  color: "var(--ink)",
                }}
              />
            </label>

            <div className="card-soft" style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
              <div className="kv mono">
                <span className="muted">Est. Winning Payout</span>
                <strong>{estPayout.toFixed(2)} USDC</strong>
              </div>
              <div className="kv mono">
                <span className="muted">Your YES / NO Stake</span>
                <span>
                  {userPosition.yes} / {userPosition.no} USDC
                </span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={market.status !== "Open" || parsedAmount <= 0}
              onClick={handleBuy}
            >
              Buy {side} Position
            </button>

            <div
              style={{
                display: "flex",
                gap: "0.5rem",
                paddingTop: "0.75rem",
                borderTop: "1px solid var(--line)",
              }}
            >
              <button
                type="button"
                className="btn"
                style={{ flex: 1 }}
                disabled={market.status === "Resolved"}
                onClick={handleResolve}
              >
                Resolve Market
              </button>
              <button
                type="button"
                className="btn"
                style={{ flex: 1 }}
                disabled={market.status !== "Resolved" || userPosition.claimed}
                onClick={handleClaim}
              >
                {userPosition.claimed ? "Claimed" : "Claim Payout"}
              </button>
            </div>

            {txNotice && <div className="note mono">{txNotice}</div>}
          </aside>
        </Reveal>
      </div>
    </div>
  );
}
