import Link from "next/link";
import type { MarketWithProbability } from "@/lib/api";
import { marketSlug } from "@/lib/slug";
import { fmtNum } from "@/lib/format";

function formatCountdown(endTime: number): string {
  const diff = endTime - Math.floor(Date.now() / 1000);
  if (diff <= 0) return "Ended";
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h left`;
}

function statusPillClass(status: MarketWithProbability["status"]): string {
  switch (status) {
    case "Open":
      return "pill pill-good";
    case "Disputed":
      return "pill pill-warn";
    case "Resolved":
      return "pill pill-good";
    case "Refunded":
      return "pill pill-slate";
  }
}

export function MarketCard({ market }: { market: MarketWithProbability }) {
  const { yes, no, totalPool } = market.probability;

  return (
    <Link
      href={`/markets/${marketSlug(market.id)}`}
      className="card card-interactive"
      style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
          <span className="pill pill-slate mono">{market.category}</span>
          <span className="pill">Oracle-settled</span>
        </span>
        <span className={statusPillClass(market.status)}>
          {market.status === "Open" && <span className="dot live" />}
          {market.status}
        </span>
      </div>

      <div>
        <h3 className="h3" style={{ fontSize: "1.12rem", marginBottom: "0.35rem" }}>
          {market.title}
        </h3>
        <div className="muted mono" style={{ fontSize: "0.78rem" }}>
          Strike: {fmtNum(market.strikePrice)} · {market.assetSymbol}
        </div>
      </div>

      <div>
        <div
          className="kv mono"
          style={{ fontSize: "0.82rem", marginBottom: "0.45rem" }}
        >
          <span style={{ color: "var(--good)", fontWeight: 600 }}>
            YES {yes}%
          </span>
          <span style={{ color: "var(--bad)", fontWeight: 600 }}>
            NO {no}%
          </span>
        </div>
        <div className="prob-bar">
          <div className="prob-yes" style={{ width: `${yes}%` }} />
          <div className="prob-no" style={{ width: `${no}%` }} />
        </div>
      </div>

      <div
        className="kv muted"
        style={{
          fontSize: "0.8rem",
          paddingTop: "0.65rem",
          borderTop: "1px solid var(--line)",
        }}
      >
        <span className="mono">
          Pool: {fmtNum(totalPool)} USDC
        </span>
        <span className="mono" suppressHydrationWarning>
          {formatCountdown(market.endTime)}
        </span>
      </div>
    </Link>
  );
}
