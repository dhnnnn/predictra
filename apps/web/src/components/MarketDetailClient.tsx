"use client";

import { useState, useEffect } from "react";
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
import {
  buyPositionOnChain,
  sellPositionOnChain,
  resolveMarketOnChain,
  claimOnChain,
  createUsdcTrustline,
} from "@/lib/transactions";
import { useWallet } from "@/components/WalletProvider";
import { Reveal } from "@/components/Reveal";
import { ProbabilityChart } from "@/components/ProbabilityChart";
import { fmtNum, fmtPrice } from "@/lib/format";

interface Props {
  initialMarket: MarketWithProbability;
  initialOracle: OracleConsensus;
}

export function MarketDetailClient({ initialMarket, initialOracle }: Props) {
  const { address, connect } = useWallet();
  const [market, setMarket] = useState(initialMarket);
  const [oracle, setOracle] = useState(initialOracle);
  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [amount, setAmount] = useState("10");
  const [userPosition, setUserPosition] = useState({ yes: 0, no: 0, claimed: false });
  const [txNotice, setTxNotice] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [trustlineSet, setTrustlineSet] = useState<boolean | null>(null);
  // `Date.now()` differs between server render and hydration, so the end-time
  // gate is only evaluated once mounted.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Check whether the connected wallet already has a USDC trustline, via
  // Horizon (public read, no auth needed). null = unknown/not checked.
  useEffect(() => {
    if (!address) {
      setTrustlineSet(null);
      return;
    }
    let cancelled = false;
    fetch(
      `https://horizon-testnet.stellar.org/accounts/${address}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((acct: { balances?: Array<{ asset_code?: string; asset_issuer?: string }> } | null) => {
        if (cancelled) return;
        const hasUsdc = (acct?.balances ?? []).some(
          (b) =>
            b.asset_code === "USDC" &&
            b.asset_issuer ===
              "GADMJ2H6ASNRPWLV7KG3S7HDRSV5SLGL27RBPXR6EDOHPG4UOSKMDIDQ"
        );
        setTrustlineSet(hasUsdc);
      })
      .catch(() => {
        if (!cancelled) setTrustlineSet(null);
      });
    return () => {
      cancelled = true;
    };
  }, [address]);

  // Create the USDC trustline with one wallet signature (Freighter's asset
  // search only lists verified mainnet assets, so testnet needs this path).
  const handleCreateTrustline = async () => {
    if (!address || busy) return;
    setBusy(true);
    setTxNotice("Building trustline transaction…");
    try {
      const result = await createUsdcTrustline(address);
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setTrustlineSet(true);
        setTxNotice("✅ USDC trustline created — you can now buy positions.");
      } else {
        setTxNotice(`⏳ Trustline submitted (${result.hash.slice(0, 8)}…) — confirming.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Trustline failed.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  const prob = computeImpliedProbability(market.totalYes, market.totalNo);
  const totalPool = market.totalYes + market.totalNo;
  const ended = mounted && market.endTime * 1000 <= Date.now();
  const parsedAmount = Math.max(0, Number(amount) || 0);

  const estPayout = (() => {
    if (parsedAmount <= 0) return 0;
    const newYes = market.totalYes + (side === "YES" ? parsedAmount : 0);
    const newNo = market.totalNo + (side === "NO" ? parsedAmount : 0);
    const winPool = side === "YES" ? newYes : newNo;
    return winPool > 0 ? (parsedAmount * (newYes + newNo)) / winPool : 0;
  })();

  const handleBuy = async () => {
    if (parsedAmount <= 0 || market.status !== "Open" || busy) return;
    // Wallet must be connected: the buy is a REAL on-chain transaction that
    // the user signs in their own wallet (real USDC leaves their balance).
    if (!address) {
      setTxNotice("Connect your wallet first — buying moves real USDC on-chain.");
      return;
    }
    setBusy(true);
    setTxNotice("Building transaction…");
    setTxHash(null);
    try {
      const result = await buyPositionOnChain({
        sourceAddress: address,
        marketId: market.id,
        isYes: side === "YES",
        amount: parsedAmount,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        // Only touch local state AFTER on-chain confirmation.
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
          `✅ Bought ${parsedAmount} USDC ${side} — confirmed on Stellar Testnet.`
        );
      } else if (result.status === "PENDING") {
        setTxNotice(
          `⏳ Transaction submitted (${result.hash.slice(0, 8)}…) — still confirming.`
        );
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Transaction did not complete.";
      // Wallet popup closed / rejected is a normal user action, not an error.
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  // Exit anytime: sell part or all of the YES/NO stake back to the pool at
  // par (principal back) while the market is open — Polymarket-style exit.
  const [sellAmount, setSellAmount] = useState("");
  const [sellSide, setSellSide] = useState<"YES" | "NO">("YES");
  const handleSell = async (isYes: boolean, maxStake: number, label: string) => {
    if (!address || busy) return;
    const amt = Number(sellAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setTxNotice("❌ Enter a valid amount to sell.");
      return;
    }
    if (amt > maxStake) {
      setTxNotice(`❌ You only hold ${maxStake} USDC of ${label}.`);
      return;
    }
    setBusy(true);
    setTxNotice("Building exit transaction…");
    setTxHash(null);
    try {
      const result = await sellPositionOnChain({
        sourceAddress: address,
        marketId: market.id,
        isYes,
        amount: amt,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setMarket((prev) => ({
          ...prev,
          totalYes: prev.totalYes - (isYes ? amt : 0),
          totalNo: prev.totalNo - (isYes ? amt : 0),
        }));
        setUserPosition((prev) => ({
          ...prev,
          yes: prev.yes - (isYes ? amt : 0),
          no: prev.no - (isYes ? amt : 0),
        }));
        setTxNotice(
          `✅ Exited ${amt} USDC ${label} — principal back on-chain.`
        );
        setSellAmount("");
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Transaction did not complete.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateDeviation = async (multiplier: number) => {    setBusy(true);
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

  const handleResolve = async () => {
    if (!address) {
      setTxNotice(
        "Connect your wallet first — resolving is an on-chain transaction."
      );
      return;
    }
    if (oracle.breakerTripped) {
      setMarket((prev) => ({ ...prev, status: "Disputed" }));
      setTxNotice(
        `Resolution blocked by Circuit Breaker (spread ${oracle.spreadBps} bps).`
      );
      return;
    }
    setBusy(true);
    setTxNotice("Building resolve transaction…");
    setTxHash(null);
    try {
      const result = await resolveMarketOnChain({
        sourceAddress: address,
        marketId: market.id,
        assetSymbol: market.assetSymbol,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        const yesWins = oracle.medianPrice >= market.strikePrice;
        setMarket((prev) => ({
          ...prev,
          status: "Resolved",
          outcome: yesWins,
          resolvedPrice: oracle.medianPrice,
        }));
        setTxNotice(
          `✅ Market resolved on-chain by median ($${oracle.medianPrice}) -> ${
            yesWins ? "YES" : "NO"
          } wins. Winners can now claim.`
        );
      } else if (result.status === "PENDING") {
        setTxNotice(
          `⏳ Resolve submitted (${result.hash.slice(0, 8)}…) — still confirming.`
        );
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Resolve did not complete.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Cancelled — nothing changed."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async () => {
    if (market.status !== "Resolved" || userPosition.claimed || busy) return;
    if (!address) {
      setTxNotice("Connect your wallet first to claim your payout on-chain.");
      return;
    }
    setBusy(true);
    setTxNotice("Building claim transaction…");
    try {
      const result = await claimOnChain({
        sourceAddress: address,
        marketId: market.id,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setUserPosition((prev) => ({ ...prev, claimed: true }));
        setTxNotice("✅ Payout claimed from parimutuel pool — confirmed on-chain.");
      } else {
        setTxNotice(`⏳ Claim submitted (${result.hash.slice(0, 8)}…) — confirming.`);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Claim did not complete.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  const spreadPct = Math.min(100, (oracle.spreadBps / 1000) * 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
      <Reveal>
        <div>
          <Link
            href="/markets"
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
            <span className="pill">Oracle-settled</span>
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
            Asset: {market.assetSymbol} · Strike: ${fmtNum(market.strikePrice)} · Pool: {fmtNum(totalPool)} USDC
          </p>
          <p
            className="muted"
            style={{ margin: "0.5rem 0 0", fontSize: "0.82rem", maxWidth: "60ch" }}
          >
            Ends{" "}
            {new Date(market.endTime * 1000).toLocaleString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "UTC",
            })}{" "}
            UTC. At expiry the contract reads the three oracle feeds and
            settles on the <strong>median</strong>. If the feeds diverge by
            more than 500 bps, the circuit breaker pauses resolution and
            stakes become refundable.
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

          <Reveal delay={60}>
            <section className="card">
              <ProbabilityChart
                kind="market"
                id={market.id}
                currentYes={prob.yesPct}
              />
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
                          ${fmtPrice(r.price)}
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
                    {fmtPrice(oracle.medianPrice)}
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

            {address && trustlineSet === false && (
              <div
                className="card-soft"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.5rem",
                  borderColor: "var(--line-strong)",
                }}
              >
                <span style={{ fontSize: "0.85rem" }}>
                  ⚠️ Your wallet has no USDC trustline yet — required before
                  buying.
                </span>
                <button
                  type="button"
                  className="btn"
                  disabled={busy}
                  onClick={handleCreateTrustline}
                >
                  {busy ? "Signing…" : "Create USDC Trustline (1 click)"}
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                market.status !== "Open" ||
                parsedAmount <= 0 ||
                busy ||
                (!address && busy)
              }
              onClick={address ? handleBuy : connect}
            >
              {busy
                ? "Confirming in wallet…"
                : address
                  ? `Buy ${side} Position (on-chain)`
                  : "Connect Wallet to Buy"}
            </button>

            {(userPosition.yes > 0 || userPosition.no > 0) &&
              market.status === "Open" && (
                <p className="muted" style={{ fontSize: "0.78rem", margin: 0 }}>
                  🔁 <strong>Exit anytime</strong> — your stake can be sold back
                  at par in the Exit panel below.
                </p>
              )}
            {!address && (
              <p className="muted" style={{ fontSize: "0.78rem", margin: 0 }}>
                Buying is a real Stellar transaction — your wallet will ask you
                to approve and sign it, and USDC leaves your balance on-chain.
              </p>
            )}
            {txHash && (
              <a
                href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mono"
                style={{ fontSize: "0.78rem", wordBreak: "break-all" }}
              >
                View transaction {txHash.slice(0, 10)}… ↗
              </a>
            )}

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
                disabled={busy || market.status === "Resolved" || !ended}
                title={
                  !ended
                    ? "Available after the market end time"
                    : "Settle with the median of live oracle prices"
                }
                onClick={() => void handleResolve()}
              >
                {busy
                  ? "…"
                  : !ended
                    ? "Resolve (after end)"
                    : "Resolve Market"}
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

            {txNotice && <div className="note mono">{txNotice}</div>}          </aside>
        </Reveal>
      </div>

      {market.status === "Open" &&
        (userPosition.yes > 0 || userPosition.no > 0) && (
          <Reveal delay={160}>
            <section
              className="card"
              style={{
                marginTop: "1.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
              }}
            >
              <div>
                <h2 className="h2" style={{ marginBottom: "0.35rem" }}>
                  Exit Anytime
                </h2>
                <p className="muted" style={{ fontSize: "0.85rem", margin: 0 }}>
                  Sell part or all of your stake back at par while the market is
                  open. You give up the upside for liquidity — the remaining
                  winners&apos; payout ratio improves.
                </p>
              </div>
              {(
                [
                  { isYes: true, stake: userPosition.yes, label: "YES" },
                  { isYes: false, stake: userPosition.no, label: "NO" },
                ] as const
              )
                .filter((s) => s.stake > 0)
                .map((s) => (
                  <div
                    key={s.label}
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      className="pill"
                      style={{
                        color: s.isYes ? "var(--good)" : "var(--bad)",
                        background: s.isYes ? "var(--good-bg)" : "var(--bad-bg)",
                        fontWeight: 700,
                      }}
                    >
                      {s.label} {fmtNum(s.stake)} USDC
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      max={s.stake}
                      placeholder={`Max ${fmtNum(s.stake)}`}
                      value={sellSide === s.label ? sellAmount : ""}
                      onFocus={() => setSellSide(s.label)}
                      onChange={(e) => {
                        setSellSide(s.label);
                        setSellAmount(e.target.value);
                      }}
                      className="mono"
                      style={{
                        flex: 1,
                        minWidth: "90px",
                        padding: "0.5rem 0.6rem",
                        borderRadius: "var(--radius-sm)",
                        border: "1px solid var(--line-strong)",
                        background: "var(--paper)",
                        fontSize: "0.9rem",
                        color: "var(--ink)",
                      }}
                    />
                    <button
                      type="button"
                      className="btn"
                      disabled={busy || sellSide !== s.label || Number(sellAmount) <= 0}
                      onClick={() => void handleSell(s.isYes, s.stake, s.label)}
                    >
                      {busy && sellSide === s.label ? "…" : `Sell ${s.label}`}
                    </button>
                  </div>
                ))}
            </section>
          </Reveal>
        )}
    </div>
  );
}
