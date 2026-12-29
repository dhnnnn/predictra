"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createMarketOnChain, createEventMarketOnChain } from "@/lib/transactions";

const ASSET_PRESETS = [
  { symbol: "XLM", label: "Stellar Lumens (XLM)" },
  { symbol: "BTC", label: "Bitcoin (BTC)" },
  { symbol: "ETH", label: "Ethereum (ETH)" },
  { symbol: "EURUSD", label: "EUR/USD" },
  { symbol: "XAUUSD", label: "Gold (XAU/USD)" },
];

const DURATION_PRESETS = [
  { label: "1 day", hours: 24 },
  { label: "3 days", hours: 72 },
  { label: "1 week", hours: 24 * 7 },
  { label: "1 month", hours: 24 * 30 },
];

const inputStyle = {
  padding: "0.65rem 0.75rem",
  borderRadius: "var(--radius-sm)",
  border: "1px solid var(--line-strong)",
  background: "var(--paper)",
  fontSize: "0.95rem",
  color: "var(--ink)",
} as const;

/**
 * Two market kinds, both real on-chain transactions:
 * - Price market: asset + strike, settled by the 3-oracle median.
 * - Community event: any yes/no question, creator resolves with evidence.
 */
export function CreateMarketModal({
  open,
  onClose,
  walletAddress,
  onConnectNeeded,
}: {
  open: boolean;
  onClose: () => void;
  walletAddress: string | null;
  onConnectNeeded: () => void;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"price" | "event">("price");
  const [assetSymbol, setAssetSymbol] = useState("XLM");
  const [customAsset, setCustomAsset] = useState("");
  const [strikePrice, setStrikePrice] = useState("");
  const [question, setQuestion] = useState("");
  const [criteria, setCriteria] = useState("");
  const [durationHours, setDurationHours] = useState<number>(72);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setNotice(null);
      setBusy(false);
    }
  }, [open]);

  if (!open) return null;

  const symbol = (customAsset.trim() || assetSymbol).toUpperCase();

  const handleSubmit = async () => {
    if (!walletAddress) {
      onConnectNeeded();
      return;
    }
    setBusy(true);
    try {
      const endTime = Math.floor(Date.now() / 1000) + durationHours * 3600;

      if (mode === "event") {
        if (question.trim().length < 5) {
          setNotice("❌ Question must be at least 5 characters.");
          setBusy(false);
          return;
        }
        if (criteria.trim().length < 10) {
          setNotice(
            "❌ Add resolution criteria (at least 10 characters) — how will you decide YES vs NO, and what sources count?"
          );
          setBusy(false);
          return;
        }
        setNotice("Building create_event_market transaction…");
        const result = await createEventMarketOnChain({
          sourceAddress: walletAddress,
          question: question.trim(),
          endTime,
        });
        if (result.status === "SUCCESS") {
          // Persist the resolution criteria off-chain (best effort — the
          // on-chain creation is already confirmed at this point). The new
          // event's id is the current count + 1 (ids are sequential).
          try {
            const evRes = await fetch("/api/events", { cache: "no-store" });
            const evs = evRes.ok ? await evRes.json() : [];
            const newId = Array.isArray(evs)
              ? Math.max(0, ...evs.map((e: { id: number }) => e.id)) + 1
              : 1;
            await fetch(`/api/events/${newId}/resolve-note`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ evidenceUrl: criteria.trim() }),
            });
          } catch {
            // non-fatal: criteria is supplementary metadata
          }
          setNotice("✅ Community event created on-chain! Refreshing…");
          setTimeout(() => {
            onClose();
            router.push("/markets");
            router.refresh();
          }, 4000);
        } else {
          setNotice(`⏳ Submitted — status ${result.status}.`);
        }
        return;
      }

      const strike = Number(strikePrice);
      if (!Number.isFinite(strike) || strike <= 0) {
        setNotice("❌ Enter a valid strike price.");
        setBusy(false);
        return;
      }
      setNotice("Building create_market transaction…");
      const result = await createMarketOnChain({
        sourceAddress: walletAddress,
        assetSymbol: symbol,
        strikePrice: strike,
        endTime,
      });
      if (result.status === "SUCCESS") {
        setNotice("✅ Market created on-chain! Refreshing…");
        setTimeout(() => {
          onClose();
          router.push("/markets");
          router.refresh();
        }, 4000);
      } else {
        setNotice(`⏳ Submitted — status ${result.status}.`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Create failed.";
      const lower = msg.toLowerCase();
      if (lower.includes("reject") || lower.includes("close") || lower.includes("declined")) {
        setNotice("Transaction cancelled — nothing was spent.");
      } else {
        setNotice(`❌ ${msg}`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create market"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(10, 10, 12, 0.6)",
        backdropFilter: "blur(4px)",
        padding: "1rem",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        className="card"
        style={{
          width: "min(480px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h3 className="h3" style={{ margin: 0 }}>
            Create a Market
          </h3>
          <button
            type="button"
            className="btn"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="seg" role="tablist" aria-label="Market kind">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "price"}
            className={`seg-btn ${mode === "price" ? "active" : ""}`}
            onClick={() => setMode("price")}
            disabled={busy}
          >
            📈 Price market
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "event"}
            className={`seg-btn ${mode === "event" ? "active" : ""}`}
            onClick={() => setMode("event")}
            disabled={busy}
          >
            🗳️ Community event
          </button>
        </div>

        {mode === "price" ? (
          <>
            <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
              Will <strong>{symbol || "…"}</strong> be above the strike at
              market end? Settled by the median of three oracles.
            </p>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
              <span style={{ fontSize: "0.85rem" }}>Asset</span>
              <select
                style={inputStyle}
                value={assetSymbol}
                onChange={(e) => {
                  setAssetSymbol(e.target.value);
                  setCustomAsset("");
                }}
                disabled={busy}
              >
                {ASSET_PRESETS.map((a) => (
                  <option key={a.symbol} value={a.symbol}>
                    {a.label}
                  </option>
                ))}
                <option value="">Custom…</option>
              </select>
            </label>
            {!assetSymbol || customAsset ? (
              <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                <span style={{ fontSize: "0.85rem" }}>Custom asset symbol</span>
                <input
                  style={inputStyle}
                  value={customAsset}
                  onChange={(e) => setCustomAsset(e.target.value.toUpperCase())}
                  placeholder="e.g. SOL"
                  maxLength={12}
                  disabled={busy}
                />
                <span
                  className="muted"
                  style={{ fontSize: "0.75rem", color: "var(--warn, #b45309)" }}
                >
                  ⚠ No oracle feed exists for custom assets yet — the market
                  will settle on a static price until the feed is wired up.
                  Prefer a preset asset for a live oracle settlement.
                </span>
              </label>
            ) : null}
            <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
              <span style={{ fontSize: "0.85rem" }}>
                Strike price (USD) — resolves YES if price &gt; strike
              </span>
              <input
                style={inputStyle}
                value={strikePrice}
                onChange={(e) => setStrikePrice(e.target.value)}
                placeholder="e.g. 0.20"
                inputMode="decimal"
                disabled={busy}
              />
            </label>
          </>
        ) : (
          <>
            <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
              Ask any yes/no question. <strong>You</strong> resolve it after the
              end time — the pool pays YES or NO winners proportionally.
            </p>
            <p className="muted" style={{ margin: 0, fontSize: "0.8rem" }}>
              Community events are resolved by you with an evidence link. They
              are separate from oracle-settled hedging markets.
            </p>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
              <span style={{ fontSize: "0.85rem" }}>
                Question (max 200 chars)
              </span>
              <textarea
                style={{ ...inputStyle, minHeight: "70px", resize: "vertical" }}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g. Will the policy pass before 2027?"
                maxLength={200}
                disabled={busy}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
              <span style={{ fontSize: "0.85rem" }}>
                Resolution criteria (required)
              </span>
              <textarea
                style={{ ...inputStyle, minHeight: "60px", resize: "vertical" }}
                value={criteria}
                onChange={(e) => setCriteria(e.target.value)}
                placeholder="e.g. Resolves YES only if an official government announcement confirms it — source: official website or major news agency."
                maxLength={500}
                disabled={busy}
              />
              <span className="muted" style={{ fontSize: "0.75rem" }}>
                Write the exact rule you will settle by and where the evidence
                will come from. You attach the evidence link when resolving.
              </span>
            </label>
          </>
        )}

        <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
          <span style={{ fontSize: "0.85rem" }}>Ends in</span>
          <select
            style={inputStyle}
            value={durationHours}
            onChange={(e) => setDurationHours(Number(e.target.value))}
            disabled={busy}
          >
            {DURATION_PRESETS.map((d) => (
              <option key={d.hours} value={d.hours}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        {notice && (
          <div
            className="card-soft"
            style={{ fontSize: "0.85rem", margin: 0, wordBreak: "break-word" }}
          >
            {notice}
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void handleSubmit()}
          disabled={busy || (mode === "price" ? !strikePrice : question.trim().length < 5 || criteria.trim().length < 10)}
        >
          {busy
            ? "Signing…"
            : walletAddress
              ? mode === "price"
                ? "Create Market (on-chain)"
                : "Create Community Event (on-chain)"
              : "Connect Wallet to Create"}
        </button>
      </div>
    </div>
  );
}
