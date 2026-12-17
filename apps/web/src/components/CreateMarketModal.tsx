"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createMarketOnChain } from "@/lib/transactions";
import { marketSlug } from "@/lib/slug";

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
 * Anyone can create a market: pick an asset, strike price and end time.
 * The create_market call is a real on-chain transaction signed by the
 * user's wallet — the contract enforces end time in the future and
 * allocates the next market id.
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
  const [assetSymbol, setAssetSymbol] = useState("XLM");
  const [customAsset, setCustomAsset] = useState("");
  const [strikePrice, setStrikePrice] = useState("");
  const [durationHours, setDurationHours] = useState<number>(72);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [newMarketId, setNewMarketId] = useState<number | null>(null);

  useEffect(() => {
    if (!open) {
      setNotice(null);
      setNewMarketId(null);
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
    const strike = Number(strikePrice);
    if (!Number.isFinite(strike) || strike <= 0) {
      setNotice("❌ Enter a valid strike price.");
      return;
    }
    setBusy(true);
    setNotice("Building create_market transaction…");
    try {
      const endTime = Math.floor(Date.now() / 1000) + durationHours * 3600;
      const result = await createMarketOnChain({
        sourceAddress: walletAddress,
        assetSymbol: symbol,
        strikePrice: strike,
        endTime,
      });
      if (result.status === "SUCCESS") {
        setNewMarketId(null); // id assigned on-chain; markets list refreshes
        setNotice(
          "✅ Market created on-chain! Refreshing the markets list…"
        );
        // Give the indexer a moment, then refresh list & go to markets page
        setTimeout(() => {
          onClose();
          router.push("/markets");
          router.refresh();
        }, 4000);
      } else {
        setNotice(
          `⏳ Submitted (${result.hash.slice(0, 8)}…) — status ${result.status}.`
        );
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
        <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
          Anyone can create a hedging market. It becomes a real on-chain pool:
          Will <strong>{symbol || "…"}</strong> be above the strike at market
          end? The median of three oracles settles it.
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
          </label>
        ) : null}

        <label style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
          <span style={{ fontSize: "0.85rem" }}>
            Strike price (USD) — market resolves YES if price &gt; strike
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
          disabled={busy || !strikePrice || (!customAsset && !assetSymbol)}
        >
          {busy
            ? "Signing…"
            : walletAddress
              ? "Create Market (on-chain)"
              : "Connect Wallet to Create"}
        </button>
      </div>
    </div>
  );
}
