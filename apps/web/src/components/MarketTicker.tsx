"use client";

import { useEffect, useState } from "react";

import { HIDDEN_MARKET_IDS } from "@/lib/protocol-stats";

/**
 * Live market ticker (running text) under the hero banner.
 *
 * Shows the median oracle price for every tracked asset plus the live
 * hedging markets. Data comes from the server-side /api proxy — the browser
 * never sees the Workers URL or API key.
 */

interface AssetRow {
  symbol: string;
  price: number;
  spreadBps: number;
  breakerTripped: boolean;
}

interface MarketRow {
  id: number;
  title: string;
  pool: number;
  yes: number;
  status: string;
  endTime: number;
}

interface TickerProps {
  initialAssets: AssetRow[];
  initialMarkets: MarketRow[];
}

const TRACKED_ASSETS = ["XLM", "BTC", "ETH", "SOL", "EURUSD", "XAUUSD"] as const;

function fmtPrice(symbol: string, price: number): string {
  const digits = price >= 1000 ? 0 : price >= 10 ? 2 : 4;
  const num = price.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return symbol === "EURUSD" ? `$${num}` : num;
}

export function MarketTicker({ initialAssets, initialMarkets }: TickerProps) {
  const [assets, setAssets] = useState<AssetRow[]>(initialAssets);
  const [markets, setMarkets] = useState<MarketRow[]>(initialMarkets);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      Promise.all(
        TRACKED_ASSETS.map((a) =>
          fetch(`/api/oracles/${a}`, { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        )
      ).then((rows) => {
        if (cancelled) return;
        const next: AssetRow[] = [];
        rows.forEach((d, i) => {
          if (d && typeof d.medianPrice === "number") {
            next.push({
              symbol: TRACKED_ASSETS[i],
              price: d.medianPrice,
              spreadBps: d.spreadBps ?? 0,
              breakerTripped: Boolean(d.breakerTripped),
            });
          }
        });
        if (next.length > 0) setAssets(next);
      });
      fetch("/api/markets", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .then((rows: Array<Record<string, unknown>>) => {
          if (cancelled || !Array.isArray(rows)) return;
          // Same catalogue rules as TickerBar (SSR): open, unexpired,
          // non-smoke markets only — so the client refresh can't re-add
          // settled/expired markets the headline stats exclude.
          const now = Date.now();
          setMarkets(
            rows
              .filter((m) => {
                const id = Number(m.id);
                const endTime = Number(m.endTime ?? 0);
                return (
                  !HIDDEN_MARKET_IDS.has(id) &&
                  String(m.status ?? "") === "Open" &&
                  endTime * 1000 > now
                );
              })
              .map((m) => ({
                id: Number(m.id),
                title: String(m.title ?? ""),
                pool: Number(m.totalYes ?? 0) + Number(m.totalNo ?? 0),
                yes: Number(m.totalYes ?? 0),
                status: String(m.status ?? ""),
                endTime: Number(m.endTime ?? 0),
              }))
          );
        })
        .catch(() => {});
    };
    load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  const assetItems = assets.map((a) => (
    <span className="tk-item" key={a.symbol}>
      <span className="tk-sym">{a.symbol}</span>
      <span className="tk-price">{fmtPrice(a.symbol, a.price)}</span>
      <span className={`tk-delta ${a.breakerTripped ? "tk-bad" : "tk-ok"}`}>
        {a.breakerTripped ? "BREAKER" : `±${a.spreadBps} bps`}
      </span>
      <span className="tk-sep" aria-hidden="true">
        ·
      </span>
    </span>
  ));

  const marketItems = markets
    .filter((m) => m.status === "Open")
    .map((m, i) => (
      <span className="tk-item" key={`m-${i}`}>
        <span className="tk-sym">{m.title.replace(" by market end?", "")}</span>
        <span className="tk-price">
          {m.pool > 0
            ? `${m.yes.toLocaleString("en-US", { maximumFractionDigits: 1 })} / ${m.pool.toLocaleString("en-US", { maximumFractionDigits: 1 })} USDC YES`
            : "awaiting traders"}
        </span>
        <span className="tk-delta tk-pool">
          {m.pool.toLocaleString("en-US", { maximumFractionDigits: 1 })} USDC
        </span>
        <span className="tk-sep" aria-hidden="true">
          ·
        </span>
      </span>
    ));

  const content = [...assetItems, ...marketItems];
  if (content.length === 0) return null;

  return (
    <div className="ticker" role="marquee" aria-label="Live oracle prices and open markets">
      <span className="tk-badge">
        <span className="dot live" /> LIVE
      </span>
      <div className="tk-viewport">
        <div className="tk-track">
          <div className="tk-group">{content}</div>
          <div className="tk-group" aria-hidden="true">
            {content}
          </div>
        </div>
      </div>
    </div>
  );
}
