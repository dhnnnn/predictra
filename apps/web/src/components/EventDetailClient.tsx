"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  buyEventPositionOnChain,
  sellEventPositionOnChain,
  resolveEventOnChain,
  cancelEventOnChain,
  claimEventRefundOnChain,
  claimEventOnChain,
  createUsdcTrustline,
} from "@/lib/transactions";
import { useWallet } from "@/components/WalletProvider";
import { Reveal } from "@/components/Reveal";
import { ProbabilityChart } from "@/components/ProbabilityChart";
import { fmtNum } from "@/lib/format";
import type { EventMarketWithProbability } from "@/lib/api";

const STELLAR_USDC_ISSUER =
  "GADMJ2H6ASNRPWLV7KG3S7HDRSV5SLGL27RBPXR6EDOHPG4UOSKMDIDQ";

interface Props {
  initialEvent: EventMarketWithProbability;
}

/** Full event-market detail page: live pools, buy YES/NO, exit anytime, claim. */
export function EventDetailClient({ initialEvent }: Props) {
  const { address, connect } = useWallet();
  const [event, setEvent] = useState(initialEvent);
  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [amount, setAmount] = useState("10");
  const [sellAmount, setSellAmount] = useState("");
  const [sellSide, setSellSide] = useState<"YES" | "NO">("YES");
  const [myStake, setMyStake] = useState({ yes: 0, no: 0, claimed: false });
  const [txNotice, setTxNotice] = useState<string | null>(null);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [trustlineSet, setTrustlineSet] = useState<boolean | null>(null);
  const [evidenceUrl, setEvidenceUrl] = useState("");
  // Close-market modal: creator picks the winning side + evidence URL.
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [closeSide, setCloseSide] = useState<"YES" | "NO">("YES");
  const [closeUrl, setCloseUrl] = useState("");
  // Ticking clock: `Date.now()` differs between the server render and
  // hydration, which would otherwise produce a text mismatch.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Math.floor(Date.now() / 1000));
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 30_000);
    return () => clearInterval(t);
  }, []);

  const parsedAmount = Number(amount) || 0;

  // Trustline check (same as hedging market detail)
  useEffect(() => {
    if (!address) {
      setTrustlineSet(null);
      return;
    }
    let cancelled = false;
    fetch(`https://horizon-testnet.stellar.org/accounts/${address}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          acct: { balances?: Array<{ asset_code?: string; asset_issuer?: string }> } | null
        ) => {
          if (cancelled) return;
          const hasUsdc = (acct?.balances ?? []).some(
            (b) =>
              b.asset_code === "USDC" &&
              b.asset_issuer === STELLAR_USDC_ISSUER
          );
          setTrustlineSet(hasUsdc);
        }
      )
      .catch(() => {
        if (!cancelled) setTrustlineSet(null);
      });
    return () => {
      cancelled = true;
    };
  }, [address]);

  // Live refresh + my stake from the event-scoped position view
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch(`/api/events/${event.id}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((e) => {
          if (cancelled || !e) return;
          const totalPool = e.totalYes + e.totalNo;
          setEvent({
            ...e,
            probability: {
              yes: totalPool > 0 ? Math.round((e.totalYes / totalPool) * 100) : 50,
              no: totalPool > 0 ? 100 - Math.round((e.totalYes / totalPool) * 100) : 50,
              totalPool,
            },
          });
        })
        .catch(() => {});
    };
    load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [event.id]);

  useEffect(() => {
    if (!address) {
      setMyStake({ yes: 0, no: 0, claimed: false });
      return;
    }
    let cancelled = false;
    fetch(`/api/events/${event.id}/position?address=${address}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((p) => {
        if (cancelled || !p) return;
        setMyStake({
          yes: Number(p.yesAmount) || 0,
          no: Number(p.noAmount) || 0,
          claimed: Boolean(p.claimed),
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [address, event.id, txHash]);

  const estPayout = useMemo(() => {
    if (parsedAmount <= 0) return 0;
    const newYes = event.totalYes + (side === "YES" ? parsedAmount : 0);
    const newNo = event.totalNo + (side === "NO" ? parsedAmount : 0);
    const winPool = side === "YES" ? newYes : newNo;
    return winPool > 0 ? (parsedAmount * (newYes + newNo)) / winPool : 0;
  }, [parsedAmount, side, event.totalYes, event.totalNo]);

  const timeLeft = useMemo(() => {
    if (now === null) return "";
    const secs = event.endTime - now;
    if (secs <= 0) return "ended";
    const d = Math.floor(secs / 86400);
    const h = Math.floor((secs % 86400) / 3600);
    return d > 0 ? `${d}d ${h}h left` : `${h}h left`;
  }, [event.endTime, now]);

  const endsLabel = useMemo(
    () =>
      new Date(event.endTime * 1000).toLocaleString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }),
    [event.endTime]
  );

  const handleBuy = async () => {
    if (parsedAmount <= 0 || event.status !== "Open" || busy) return;
    if (!address) {
      setTxNotice("Connect your wallet first — buying moves real USDC on-chain.");
      return;
    }
    setBusy(true);
    setTxNotice("Building transaction…");
    setTxHash(null);
    try {
      const result = await buyEventPositionOnChain({
        sourceAddress: address,
        eventId: event.id,
        isYes: side === "YES",
        amount: parsedAmount,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setEvent((prev) => ({
          ...prev,
          totalYes: prev.totalYes + (side === "YES" ? parsedAmount : 0),
          totalNo: prev.totalNo + (side === "NO" ? parsedAmount : 0),
        }));
        setMyStake((prev) => ({
          ...prev,
          yes: prev.yes + (side === "YES" ? parsedAmount : 0),
          no: prev.no + (side === "NO" ? parsedAmount : 0),
        }));
        setTxNotice(`✅ Bought ${parsedAmount} USDC ${side} — confirmed on-chain.`);
      } else if (result.status === "PENDING") {
        setTxNotice(`⏳ Submitted (${result.hash.slice(0, 8)}…) — still confirming.`);
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transaction did not complete.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  // Exit anytime: sell stake back at par while the market is open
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
      const result = await sellEventPositionOnChain({
        sourceAddress: address,
        eventId: event.id,
        isYes,
        amount: amt,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setEvent((prev) => ({
          ...prev,
          totalYes: prev.totalYes - (isYes ? amt : 0),
          totalNo: prev.totalNo - (isYes ? amt : 0),
        }));
        setMyStake((prev) => ({
          ...prev,
          yes: prev.yes - (isYes ? amt : 0),
          no: prev.no - (isYes ? amt : 0),
        }));
        setTxNotice(`✅ Exited ${amt} USDC ${label} — principal back on-chain.`);
        setSellAmount("");
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transaction did not complete.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTrustline = async () => {
    if (!address || busy) return;
    setBusy(true);
    setTxNotice("Creating USDC trustline…");
    try {
      const result = await createUsdcTrustline(address);
      if (result.status === "SUCCESS") {
        setTrustlineSet(true);
        setTxNotice("✅ USDC trustline created — you can trade now.");
      } else {
        setTxNotice(`❌ Trustline failed (${result.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Trustline failed.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Cancelled — nothing changed."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  // Creator resolves after end time, citing a news/source URL as evidence.
  const handleResolve = async (outcome: boolean) => {
    if (!address || busy) return;
    if (!/^https?:\/\/[^\s]+$/.test(evidenceUrl.trim())) {
      setTxNotice("❌ Add a valid evidence URL (news article, official source) first.");
      return;
    }
    setBusy(true);
    setTxNotice("Building resolve transaction…");
    setTxHash(null);
    try {
      const result = await resolveEventOnChain({
        sourceAddress: address,
        eventId: event.id,
        outcome,
        evidenceUrl: evidenceUrl.trim(),
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setEvent((prev) => ({
          ...prev,
          status: "Resolved",
          outcome,
          probability: {
            ...prev.probability,
          },
        }));
        setTxNotice(
          `✅ Market resolved ${outcome ? "YES" : "NO"} — evidence saved. Winners can now claim.`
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

  // Creator closes the market from the modal: resolve on-chain with the
  // chosen winner, then record the evidence URL off-chain.
  const handleCloseSubmit = async () => {
    if (!address || busy) return;
    if (!/^https?:\/\/[^\s]+$/.test(closeUrl.trim())) {
      setTxNotice("❌ Add a valid news/source URL first.");
      return;
    }
    setCloseModalOpen(false);
    setEvidenceUrl(closeUrl.trim());
    await handleResolve(closeSide === "YES");
  };

  // Creator cancels an open market early — all participants can refund 100%.
  const handleCancel = async () => {
    if (!address || busy) return;
    setBusy(true);
    setTxNotice("Building cancel transaction…");
    setTxHash(null);
    try {
      const result = await cancelEventOnChain({
        sourceAddress: address,
        eventId: event.id,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setEvent((prev) => ({ ...prev, status: "Refunded" }));
        setTxNotice(
          "✅ Market cancelled on-chain. All participants can now refund their full stake."
        );
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Cancel did not complete.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Cancelled — nothing changed."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  // Participant (or creator) refunds full stake from a cancelled market.
  const handleRefund = async () => {
    if (!address || busy) return;
    setBusy(true);
    setTxNotice("Building refund transaction…");
    setTxHash(null);
    try {
      const result = await claimEventRefundOnChain({
        sourceAddress: address,
        eventId: event.id,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setMyStake((prev) => ({ ...prev, claimed: true }));
        setTxNotice("✅ Full stake refunded — USDC sent to your wallet.");
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Refund did not complete.";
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
    if (!address || busy) return;
    setBusy(true);
    setTxNotice("Building claim transaction…");
    setTxHash(null);
    try {
      const result = await claimEventOnChain({
        sourceAddress: address,
        eventId: event.id,
      });
      setTxHash(result.hash);
      if (result.status === "SUCCESS") {
        setMyStake((prev) => ({ ...prev, claimed: true }));
        setTxNotice("✅ Payout claimed — USDC sent to your wallet.");
      } else {
        setTxNotice(`❌ Transaction failed on-chain (${result.status}).`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Claim did not complete.";
      setTxNotice(
        msg.toLowerCase().includes("reject") || msg.toLowerCase().includes("close")
          ? "Cancelled — nothing changed."
          : `❌ ${msg}`
      );
    } finally {
      setBusy(false);
    }
  };

  const isCreator = address !== null && address === event.creator;
  const open = event.status === "Open";
  // Always derive the implied probability from the live pool totals. Keeping
  // it in separate state let optimistic buy/sell updates move the USDC totals
  // while the percentage stayed stale (e.g. 102/103 USDC shown as 80% / 20%).
  const totalPool = event.totalYes + event.totalNo;
  const pct = totalPool > 0 ? Math.round((event.totalYes / totalPool) * 100) : 50;

  return (
    <div className="shell" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <Reveal>
        <div style={{ marginBottom: "1rem" }}>
          <Link href="/markets" className="muted" style={{ fontSize: "0.85rem" }}>
            ← Back to all markets
          </Link>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className={`pill ${open ? "pill-good" : ""}`}>
              {open ? "● Open" : event.outcome === null ? event.status : event.outcome ? "YES won" : "NO won"}
            </span>
          </div>
          <span className="muted mono" style={{ fontSize: "0.85rem" }}>
            {open
              ? `${timeLeft ? `${timeLeft} · ` : ""}ends ${endsLabel} UTC`
              : `ended ${endsLabel} UTC`}
          </span>
        </div>
        <h1 className="h1" style={{ margin: "0.75rem 0 0.5rem", fontSize: "clamp(1.6rem, 4vw, 2.4rem)" }}>
          {event.question}
        </h1>
        <p className="muted" style={{ fontSize: "0.9rem", margin: 0 }}>
          Community event market — settled by its creator with a public
          evidence link. Winner pool pays proportional payouts in Predictra
          USDC.
        </p>
        {event.evidenceUrl && (
          <div
            className="card-soft"
            style={{
              marginTop: "0.75rem",
              fontSize: "0.85rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.3rem",
            }}
          >
            <span className="muted" style={{ fontSize: "0.78rem" }}>
              Resolution criteria / evidence:
            </span>
            {/^https?:\/\//.test(event.evidenceUrl) ? (
              <a
                href={event.evidenceUrl}
                target="_blank"
                rel="noreferrer"
                className="mono"
                style={{ wordBreak: "break-all" }}
              >
                {event.evidenceUrl} ↗
              </a>
            ) : (
              <span style={{ wordBreak: "break-word" }}>{event.evidenceUrl}</span>
            )}
          </div>
        )}
      </Reveal>

      <div className="grid-2" style={{ marginTop: "2rem", alignItems: "start" }}>
        <Reveal delay={60}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "0.55rem" }}>
              <span style={{ color: "var(--good)", fontWeight: 700 }}>
                YES {pct}% ({event.totalYes} USDC)
              </span>
              <span className="muted mono" style={{ fontSize: "0.85rem" }}>
                Pool: {fmtNum(totalPool)} USDC
              </span>
              <span style={{ color: "var(--bad)", fontWeight: 700 }}>
                NO {100 - pct}% ({event.totalNo} USDC)
              </span>
            </div>
            <div className="prob-bar" style={{ height: "10px" }}>
              <div className="prob-yes" style={{ width: `${pct}%` }} />
              <div className="prob-no" style={{ width: `${100 - pct}%` }} />
            </div>
            <div className="card-soft" style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
              <div className="kv mono">
                <span className="muted">YES pool</span>
                <strong>{fmtNum(event.totalYes)} USDC</strong>
              </div>
              <div className="kv mono">
                <span className="muted">NO pool</span>
                <strong>{fmtNum(event.totalNo)} USDC</strong>
              </div>
              <div className="kv mono">
                <span className="muted">Your YES / NO stake</span>
                <span>
                  {myStake.yes} / {myStake.no} USDC
                </span>
              </div>
              <div className="kv mono">
                <span className="muted">Creator</span>
                <span className="mono" style={{ fontSize: "0.78rem" }}>
                  {event.creator.slice(0, 6)}…{event.creator.slice(-4)}
                </span>
              </div>
            </div>
            <ProbabilityChart kind="event" id={event.id} currentYes={pct} />
          </div>
        </Reveal>

        <Reveal delay={120}>
          <aside className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {open && (
              <>
                <div className="seg" role="tablist" aria-label="Pick a side" style={{ width: "100%" }}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={side === "YES"}
                    className={`seg-btn ${side === "YES" ? "active" : ""}`}
                    style={{ flex: 1 }}
                    onClick={() => setSide("YES")}
                    disabled={busy}
                  >
                    YES ({pct}%)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={side === "NO"}
                    className={`seg-btn ${side === "NO" ? "active" : ""}`}
                    style={{ flex: 1 }}
                    onClick={() => setSide("NO")}
                    disabled={busy}
                  >
                    NO ({100 - pct}%)
                  </button>
                </div>

                <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                  <span className="muted" style={{ fontSize: "0.82rem" }}>Amount (USDC)</span>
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
                </div>

                {address && trustlineSet === false && (
                  <div className="card-soft" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                    <span style={{ fontSize: "0.85rem" }}>
                      ⚠️ Your wallet has no USDC trustline yet — required before buying.
                    </span>
                    <button type="button" className="btn" disabled={busy} onClick={handleCreateTrustline}>
                      {busy ? "Signing…" : "Create USDC Trustline (1 click)"}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={parsedAmount <= 0 || busy}
                  onClick={address ? handleBuy : connect}
                >
                  {busy
                    ? "Confirming in wallet…"
                    : address
                      ? `Buy ${side} (on-chain)`
                      : "Connect Wallet to Buy"}
                </button>

                {(myStake.yes > 0 || myStake.no > 0) && (
                  <p className="muted" style={{ fontSize: "0.78rem", margin: 0 }}>
                    🔁 <strong>Exit anytime</strong> — your stake can be sold
                    back at par in the Exit panel below.
                  </p>
                )}
              </>
            )}

            {event.status === "Resolved" && (
              <div className="card-soft" style={{ fontSize: "0.9rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <span>
                  This market resolved <strong>{event.outcome ? "YES" : "NO"}</strong>.
                  {myStake.claimed
                    ? " Your payout has been claimed."
                    : ""}
                </span>
                {!myStake.claimed && (myStake.yes > 0 || myStake.no > 0) && address && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={() => void handleClaim()}
                  >
                    {busy ? "Confirming in wallet…" : "Claim Payout (on-chain)"}
                  </button>
                )}
              </div>
            )}

            {isCreator && open && event.status !== "Refunded" && (
              <div className="card-soft" style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                <span style={{ fontSize: "0.85rem" }}>
                  🏁 <strong>You created this market.</strong> You can close it
                  at any time — pick the winning side and attach a news link as
                  evidence. Participants on the losing side lose their stake;
                  winners claim the whole pool.
                </span>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => setCloseModalOpen(true)}
                >
                  Close Market — Pick Winner (on-chain)
                </button>
              </div>
            )}

            {event.status === "Refunded" && (
              <div className="card-soft" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.85rem" }}>
                  ⛔ <strong>Market cancelled by its creator.</strong>{" "}
                  Participants are entitled to a full stake refund.
                </span>
                {address && !myStake.claimed && (myStake.yes > 0 || myStake.no > 0) && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={() => void handleRefund()}
                  >
                    {busy ? "Confirming in wallet…" : "Refund My Stake (on-chain)"}
                  </button>
                )}
                {address && myStake.claimed && (
                  <span className="mono" style={{ fontSize: "0.8rem", color: "var(--good)" }}>
                    ✓ Your stake has been refunded.
                  </span>
                )}
              </div>
            )}

            {isCreator && !open && event.status !== "Resolved" && event.status !== "Refunded" && (
              <div className="card-soft" style={{ fontSize: "0.85rem" }}>
                🏁 You created this market — it has ended. Resolve it with an
                evidence URL above.
              </div>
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

            {txNotice && <div className="note mono">{txNotice}</div>}
          </aside>
        </Reveal>
      </div>

      {open && (myStake.yes > 0 || myStake.no > 0) && (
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
                { isYes: true, stake: myStake.yes, label: "YES" },
                { isYes: false, stake: myStake.no, label: "NO" },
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

      {/* ---- Close Market modal (creator) ---- */}
      {closeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Close market"
          onClick={() => !busy && setCloseModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(20,20,20,0.55)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            className="card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(440px, 100%)",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              boxShadow: "0 24px 60px rgba(0,0,0,0.25)",
            }}
          >
            <div>
              <h2 className="h2" style={{ marginBottom: "0.3rem" }}>
                Close this market
              </h2>
              <p className="muted" style={{ fontSize: "0.85rem", margin: 0 }}>
                Pick the winning side and attach a public news link as
                evidence. This is final and enforced on-chain.
              </p>
            </div>

            <div className="seg" role="tablist" aria-label="Pick the winner" style={{ width: "100%" }}>
              <button
                type="button"
                role="tab"
                aria-selected={closeSide === "YES"}
                className={`seg-btn ${closeSide === "YES" ? "active" : ""}`}
                style={{
                  flex: 1,
                  color: closeSide === "YES" ? "var(--good)" : undefined,
                }}
                onClick={() => setCloseSide("YES")}
              >
                YES wins
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={closeSide === "NO"}
                className={`seg-btn ${closeSide === "NO" ? "active" : ""}`}
                style={{
                  flex: 1,
                  color: closeSide === "NO" ? "var(--bad)" : undefined,
                }}
                onClick={() => setCloseSide("NO")}
              >
                NO wins
              </button>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              <span className="muted" style={{ fontSize: "0.82rem" }}>
                Evidence URL (news article / official source)
              </span>
              <input
                type="url"
                placeholder="https://news.example.com/article…"
                value={closeUrl}
                onChange={(e) => setCloseUrl(e.target.value)}
                className="mono"
                style={{
                  padding: "0.65rem 0.75rem",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--line-strong)",
                  background: "var(--paper)",
                  fontSize: "0.85rem",
                  color: "var(--ink)",
                }}
              />
            </label>

            <div className="card-soft mono" style={{ fontSize: "0.78rem", lineHeight: 1.6 }}>
              {closeSide === "YES" ? (
                <>
                  YES pool <strong>{fmtNum(event.totalYes)}</strong> splits the
                  whole <strong>{fmtNum(totalPool)}</strong> USDC pool →{" "}
                  <strong>{totalPool > 0 ? (totalPool / event.totalYes).toFixed(2) : "—"}×</strong>{" "}
                  payout per USDC staked.
                </>
              ) : (
                <>
                  NO pool <strong>{fmtNum(event.totalNo)}</strong> splits the
                  whole <strong>{fmtNum(totalPool)}</strong> USDC pool →{" "}
                  <strong>{totalPool > 0 ? (totalPool / event.totalNo).toFixed(2) : "—"}×</strong>{" "}
                  payout per USDC staked.
                </>
              )}
            </div>

            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1 }}
                disabled={busy}
                onClick={() => setCloseModalOpen(false)}
              >
                Keep open
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={busy || !/^https?:\/\/[^\s]+$/.test(closeUrl.trim())}
                onClick={() => void handleCloseSubmit()}
              >
                {busy ? "Confirming…" : "Close & Settle (on-chain)"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
