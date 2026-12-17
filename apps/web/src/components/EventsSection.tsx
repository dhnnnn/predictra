"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { buyEventPositionOnChain, sellEventPositionOnChain } from "@/lib/transactions";
import { Reveal } from "@/components/Reveal";

interface EventMarket {
  id: number;
  question: string;
  creator: string;
  endTime: number;
  totalYes: number;
  totalNo: number;
  status: string;
  outcome: boolean | null;
}

/**
 * Polymarket-style event markets: free-form yes/no questions with a
 * parimutuel pool. Buy is a real on-chain buy_event_position invocation.
 */
export function EventsSection({ walletAddress, onConnectNeeded }: {
  walletAddress: string | null;
  onConnectNeeded: () => void;
}) {
  const router = useRouter();
  const [events, setEvents] = useState<EventMarket[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [sellAmounts, setSellAmounts] = useState<Record<number, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [myStakes, setMyStakes] = useState<Record<number, { yes: number; no: number }>>({});

  // Track our own stakes locally from successful buys/sells this session,
  // seeded from the on-chain position view when the wallet is connected.
  useEffect(() => {
    if (!walletAddress || events.length === 0) return;
    let cancelled = false;
    Promise.all(
      events.map((e) =>
        fetch(`/api/events/${e.id}/position?address=${walletAddress}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    ).then((rows) => {
      if (cancelled) return;
      const next: Record<number, { yes: number; no: number }> = {};
      rows.forEach((row, i) => {
        if (row && events[i]) {
          next[events[i].id] = { yes: Number(row.yesAmount) || 0, no: Number(row.noAmount) || 0 };
        }
      });
      setMyStakes((prev) => ({ ...prev, ...next }));
    });
    return () => {
      cancelled = true;
    };
  }, [walletAddress, events.length]);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      fetch("/api/events", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .then((rows: EventMarket[]) => {
          if (!cancelled) {
            setEvents(Array.isArray(rows) ? rows : []);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) setLoading(false);
        });
    load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  const handleSell = async (event: EventMarket, isYes: boolean) => {
    if (!walletAddress) {
      onConnectNeeded();
      return;
    }
    const amount = Number(sellAmounts[event.id] ?? "");
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("❌ Enter an amount to sell.");
      return;
    }
    setBusyId(event.id);
    setNotice(null);
    try {
      const result = await sellEventPositionOnChain({
        sourceAddress: walletAddress,
        eventId: event.id,
        isYes,
        amount,
      });
      if (result.status === "SUCCESS") {
        setMyStakes((prev) => ({
          ...prev,
          [event.id]: {
            yes: (prev[event.id]?.yes ?? 0) - (isYes ? amount : 0),
            no: (prev[event.id]?.no ?? 0) - (!isYes ? amount : 0),
          },
        }));
        setNotice(`✅ Exited ${amount} USDC — principal back on-chain.`);
        setSellAmounts((m) => ({ ...m, [event.id]: "" }));
        setTimeout(() => router.refresh(), 5000);
      } else {
        setNotice(`⏳ Submitted — status ${result.status}.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Sell failed.";
      const lower = msg.toLowerCase();
      setNotice(
        lower.includes("reject") || lower.includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleBuy = async (event: EventMarket, isYes: boolean) => {
    if (!walletAddress) {
      onConnectNeeded();
      return;
    }
    const amount = Number(amounts[event.id] ?? "");
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("❌ Enter an amount first.");
      return;
    }
    setBusyId(event.id);
    setNotice(null);
    try {
      const result = await buyEventPositionOnChain({
        sourceAddress: walletAddress,
        eventId: event.id,
        isYes,
        amount,
      });
      if (result.status === "SUCCESS") {
        setNotice(
          `✅ Position on "${event.question.slice(0, 40)}…" — tx ${result.hash.slice(0, 10)}…`
        );
        setTimeout(() => router.refresh(), 5000);
      } else {
        setNotice(`⏳ Submitted — status ${result.status}.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Buy failed.";
      const lower = msg.toLowerCase();
      setNotice(
        lower.includes("reject") || lower.includes("close")
          ? "Transaction cancelled — nothing was spent."
          : `❌ ${msg}`
      );
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <Reveal>
        <p className="muted" style={{ fontSize: "0.9rem" }}>
          Loading event markets…
        </p>
      </Reveal>
    );
  }

  if (events.length === 0) {
    return (
      <Reveal>
        <p className="muted" style={{ fontSize: "0.9rem" }}>
          No event markets yet — create the first one with the button above!
        </p>
      </Reveal>
    );
  }

  const total = (e: EventMarket) => e.totalYes + e.totalNo;
  const yesPct = (e: EventMarket) =>
    total(e) > 0 ? Math.round((e.totalYes / total(e)) * 100) : 50;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {notice && (
        <div className="card-soft" style={{ fontSize: "0.85rem", margin: 0 }}>
          {notice}
        </div>
      )}
      {events.map((event, i) => {
        const pct = yesPct(event);
        const ended = event.status !== "Open";
        return (
          <Reveal key={event.id} delay={i * 50}>
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                <span className="pill">
                  Event #{event.id}
                </span>
                <span className={`pill ${event.status === "Open" ? "pill-good" : ""}`}>
                  {ended
                    ? event.outcome === null
                      ? event.status
                      : event.outcome
                        ? "YES won"
                        : "NO won"
                    : "● Open"}
                </span>
              </div>
              <h3 style={{ margin: 0, fontSize: "1.05rem" }}>{event.question}</h3>
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.85rem",
                    marginBottom: "0.35rem",
                  }}
                >
                  <span style={{ color: "var(--good, #2e7d32)" }}>YES {pct}%</span>
                  <span className="muted">Pool: {total(event).toLocaleString()} USDC</span>
                  <span style={{ color: "var(--bad, #c62828)" }}>NO {100 - pct}%</span>
                </div>
                <div
                  style={{
                    height: "8px",
                    borderRadius: "4px",
                    overflow: "hidden",
                    display: "flex",
                    background: "var(--line)",
                  }}
                >
                  <div style={{ width: `${pct}%`, background: "var(--good, #2e7d32)" }} />
                  <div style={{ width: `${100 - pct}%`, background: "var(--bad, #c62828)" }} />
                </div>
              </div>
              {!ended && (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      placeholder="USDC"
                      value={amounts[event.id] ?? ""}
                      onChange={(e) =>
                        setAmounts((m) => ({ ...m, [event.id]: e.target.value }))
                      }
                      className="mono"
                      style={{
                        width: "90px",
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
                      className="btn btn-primary"
                      disabled={busyId === event.id}
                      onClick={() => void handleBuy(event, true)}
                    >
                      {busyId === event.id ? "…" : "Buy YES"}
                    </button>
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === event.id}
                      onClick={() => void handleBuy(event, false)}
                    >
                      {busyId === event.id ? "…" : "Buy NO"}
                    </button>
                  </div>
                  {(myStakes[event.id]?.yes ?? 0) > 0 || (myStakes[event.id]?.no ?? 0) > 0 ? (
                    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                      <span className="muted mono" style={{ fontSize: "0.78rem" }}>
                        Your stake: {myStakes[event.id]?.yes ?? 0} YES / {myStakes[event.id]?.no ?? 0} NO
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Sell amt"
                        value={sellAmounts[event.id] ?? ""}
                        onChange={(e) =>
                          setSellAmounts((m) => ({ ...m, [event.id]: e.target.value }))
                        }
                        className="mono"
                        style={{
                          width: "90px",
                          padding: "0.5rem 0.6rem",
                          borderRadius: "var(--radius-sm)",
                          border: "1px solid var(--line-strong)",
                          background: "var(--paper)",
                          fontSize: "0.9rem",
                          color: "var(--ink)",
                        }}
                      />
                      {(myStakes[event.id]?.yes ?? 0) > 0 && (
                        <button
                          type="button"
                          className="btn"
                          disabled={busyId === event.id}
                          onClick={() => void handleSell(event, true)}
                        >
                          {busyId === event.id ? "…" : "Sell YES"}
                        </button>
                      )}
                      {(myStakes[event.id]?.no ?? 0) > 0 && (
                        <button
                          type="button"
                          className="btn"
                          disabled={busyId === event.id}
                          onClick={() => void handleSell(event, false)}
                        >
                          {busyId === event.id ? "…" : "Sell NO"}
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </Reveal>
        );
      })}
    </div>
  );
}
