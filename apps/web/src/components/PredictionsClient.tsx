"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { useWallet, shortAddr } from "@/components/WalletProvider";
import { marketSlug, eventSlug } from "@/lib/slug";
import { fmtNum } from "@/lib/format";

interface PricePosition {
  marketId: number;
  yesAmount: number;
  noAmount: number;
  claimed: boolean;
  market: {
    id: number;
    title: string;
    assetSymbol: string;
    strikePrice: number;
    endTime: number;
    status: string;
    outcome: boolean | null;
  } | null;
}

interface EventPosition {
  eventId: number;
  yesAmount: number;
  noAmount: number;
  claimed: boolean;
  event: {
    question: string;
    status: string;
    outcome: boolean | null;
    endTime: number;
  } | null;
}

interface PortfolioData {
  positions: PricePosition[];
  eventPositions: EventPosition[];
}

interface CreatedEvent {
  id: number;
  question: string;
  creator: string;
  endTime: number;
  totalYes: number;
  totalNo: number;
  status: string;
  outcome: boolean | null;
}

function timeLeft(endTime: number): string {
  const secs = endTime - Math.floor(Date.now() / 1000);
  if (secs <= 0) return "ended";
  const d = Math.floor(secs / 86400);
  const h = Math.floor((secs % 86400) / 3600);
  return d > 0 ? `${d}d ${h}h left` : `${h}h left`;
}

function SideBadge({ side }: { side: string }) {
  const yes = side === "YES";
  return (
    <span
      className="pill"
      style={{
        color: yes ? "var(--good)" : "var(--bad)",
        background: yes ? "var(--good-bg)" : "var(--bad-bg)",
        fontWeight: 700,
      }}
    >
      {side}
    </span>
  );
}

function StatusPill({ status, outcome }: { status: string; outcome: boolean | null }) {
  if (status !== "Open" && outcome !== null) {
    return (
      <span className="pill" style={{ fontWeight: 600 }}>
        {outcome ? "YES won" : "NO won"}
      </span>
    );
  }
  return (
    <span className={`pill ${status === "Open" ? "pill-good" : ""}`}>
      {status === "Open" ? "● Open" : status}
    </span>
  );
}

/**
 * My Activity: every on-chain position the connected wallet holds,
 * across hedging (price) markets and community event markets.
 * Data comes from real position views on the contract via /api/portfolio.
 */
export function PredictionsClient() {
  const { address, connecting, connect, disconnect } = useWallet();
  const [data, setData] = useState<PortfolioData | null>(null);
  const [createdEvents, setCreatedEvents] = useState<CreatedEvent[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!address) {
      setData(null);
      setCreatedEvents([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch(`/api/portfolio/${address}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: (PortfolioData & { error?: string }) | null) => {
          if (cancelled) return;
          if (d && !d.error) {
            setData({ positions: d.positions ?? [], eventPositions: d.eventPositions ?? [] });
          }
          setLoading(false);
        })
        .catch(() => {
          if (!cancelled) setLoading(false);
        });
    };
    load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [address]);

  // Markets this wallet created (event markets store their creator on-chain).
  useEffect(() => {
    if (!address) {
      setCreatedEvents([]);
      return;
    }
    let cancelled = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/events", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .then((rows: CreatedEvent[]) => {
          if (cancelled || !Array.isArray(rows)) return;
          setCreatedEvents(rows.filter((e) => e.creator === address));
        })
        .catch(() => {});
    };
    load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [address]);

  const pricePositions = data?.positions ?? [];
  const eventPositions = data?.eventPositions ?? [];
  // Only genuinely open positions count toward "Total Stake" — stakes in
  // resolved/refunded markets are settled funds, not open exposure.
  const openPrice = pricePositions.filter(
    (p) => !p.market || p.market.status === "Open"
  );
  const openEvents = eventPositions.filter(
    (p) => !p.event || p.event.status === "Open"
  );
  const totalStake =
    openPrice.reduce((a, p) => a + p.yesAmount + p.noAmount, 0) +
    openEvents.reduce((a, p) => a + p.yesAmount + p.noAmount, 0);
  const hasAny =
    pricePositions.length > 0 ||
    eventPositions.length > 0 ||
    createdEvents.length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <Reveal>
        <section
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            gap: "1rem",
            flexWrap: "wrap",
          }}
        >
          <div>
            <p className="eyebrow">Your on-chain activity</p>
            <h1 className="h1">My Activity</h1>
            <p className="lead">
              Every market you&apos;ve entered — hedging positions and event
              bets — straight from the contract&apos;s position storage. Exit
              anytime while a market is open, claim after resolution.
            </p>
          </div>
          {address ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", alignItems: "flex-end" }}>
              <span className="mono" style={{ fontSize: "0.85rem" }}>
                {shortAddr(address)}
              </span>
              <button type="button" className="btn" onClick={() => void disconnect()}>
                Disconnect
              </button>
            </div>
          ) : null}
        </section>
      </Reveal>

      {!address ? (
        <Reveal delay={60}>
          <section className="card" style={{ textAlign: "center", padding: "3.5rem 1.5rem" }}>
            <div style={{ fontSize: "2.2rem", marginBottom: "0.75rem" }}>🔮</div>
            <h2 className="h2" style={{ marginBottom: "0.5rem" }}>
              Connect your wallet to see your predictions
            </h2>
            <p className="muted" style={{ maxWidth: "34rem", margin: "0 auto 1.5rem" }}>
              Your YES/NO stakes across all markets live on-chain under your
              address. Connect a Stellar wallet (Freighter, xBull, Lobstr,
              Hana, MetaMask Snaps…) to load them.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void connect()}
              disabled={connecting}
            >
              {connecting ? "Connecting…" : "Connect Wallet"}
            </button>
          </section>
        </Reveal>
      ) : (
        <>
          <Reveal delay={60}>
            <section className="grid-4" aria-label="Portfolio summary">
              <div className="card">
                <div className="kpi-label">Hedging Positions</div>
                <div className="kpi-value">{pricePositions.length}</div>
                <div className="kpi-sub">Price markets (YES / NO)</div>
              </div>
              <div className="card">
                <div className="kpi-label">Event Positions</div>
                <div className="kpi-value">{eventPositions.length}</div>
                <div className="kpi-sub">Community YES/NO questions</div>
              </div>
              <div className="card">
                <div className="kpi-label">Markets Created</div>
                <div className="kpi-value">{createdEvents.length}</div>
                <div className="kpi-sub">You resolve these</div>
              </div>
              <div className="card">
                <div className="kpi-label">Total Stake</div>
                <div className="kpi-value">{fmtNum(totalStake)} USDC</div>
                <div className="kpi-sub">Across open markets only</div>
              </div>
            </section>
          </Reveal>

          {loading && !data && (
            <Reveal>
              <p className="muted" style={{ fontSize: "0.9rem" }}>
                Scanning the contract for your positions…
              </p>
            </Reveal>
          )}

          {data && !hasAny && (
            <Reveal>
              <section className="card" style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}>
                <p style={{ marginBottom: "1rem" }}>
                  No positions yet for <span className="mono">{shortAddr(address)}</span>.
                </p>
                <Link href="/markets" className="btn btn-primary" style={{ textDecoration: "none" }}>
                  Browse markets to place your first prediction
                </Link>
              </section>
            </Reveal>
          )}

          {pricePositions.length > 0 && (
            <Reveal delay={90}>
              <section className="card">
                <h2 className="h2" style={{ marginBottom: "1rem" }}>
                  Hedging Markets
                </h2>
                <div className="list">
                  {pricePositions.map((p) => (
                    <div className="list-row" key={p.marketId}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                          {p.yesAmount > 0 && <SideBadge side="YES" />}
                          {p.noAmount > 0 && <SideBadge side="NO" />}
                          <StatusPill status={p.market?.status ?? "Open"} outcome={p.market?.outcome ?? null} />
                        </div>
                        <div style={{ fontWeight: 600 }}>
                          {p.market?.title ?? `Market #${p.marketId}`}
                        </div>
                        <div className="muted mono" style={{ fontSize: "0.8rem" }}>
                          {p.yesAmount > 0 && <span>YES {p.yesAmount} USDC · </span>}
                          {p.noAmount > 0 && <span>NO {p.noAmount} USDC · </span>}
                          {p.market ? timeLeft(p.market.endTime) : ""}
                          {p.claimed ? " · claimed" : ""}
                        </div>
                      </div>
                      <Link href={`/markets/${marketSlug(p.marketId)}`} className="btn">
                        View market
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            </Reveal>
          )}

          {eventPositions.length > 0 && (
            <Reveal delay={120}>
              <section className="card">
                <h2 className="h2" style={{ marginBottom: "1rem" }}>
                  Community Events
                </h2>
                <div className="list">
                  {eventPositions.map((p) => (
                    <div className="list-row" key={p.eventId}>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                          {p.yesAmount > 0 && <SideBadge side="YES" />}
                          {p.noAmount > 0 && <SideBadge side="NO" />}
                          <StatusPill
                            status={p.event?.status ?? "Open"}
                            outcome={p.event?.outcome ?? null}
                          />
                        </div>
                        <div style={{ fontWeight: 600 }}>
                          {p.event?.question ?? `Event #${p.eventId}`}
                        </div>
                        <div className="muted mono" style={{ fontSize: "0.8rem" }}>
                          {p.yesAmount > 0 && <span>YES {p.yesAmount} USDC · </span>}
                          {p.noAmount > 0 && <span>NO {p.noAmount} USDC · </span>}
                          {p.event ? timeLeft(p.event.endTime) : ""}
                          {p.claimed ? " · claimed" : ""}
                        </div>
                      </div>
                      <Link href={`/markets/event/${eventSlug(p.eventId)}`} className="btn">
                        View market
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            </Reveal>
          )}
        {createdEvents.length > 0 && (
            <Reveal delay={150}>
              <section className="card">
                <h2 className="h2" style={{ marginBottom: "0.35rem" }}>
                  Markets You Created
                </h2>
                <p className="muted" style={{ fontSize: "0.85rem", marginBottom: "1rem" }}>
                  You are the resolver. Open a market to see its Resolve panel
                  once the end time passes — resolution requires an evidence URL.
                </p>
                <div className="list">
                  {createdEvents.map((e) => {
                    const ended = e.endTime * 1000 <= Date.now();
                    return (
                      <div className="list-row" key={e.id}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
                          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                            <span className="pill">Event #{e.id}</span>
                            <StatusPill status={e.status} outcome={e.outcome} />
                            {e.status === "Open" && ended && (
                              <span className="pill" style={{ color: "var(--bad)", fontWeight: 700 }}>
                                needs resolution
                              </span>
                            )}
                          </div>
                          <div style={{ fontWeight: 600 }}>{e.question}</div>
                          <div className="muted mono" style={{ fontSize: "0.8rem" }}>
                            Pool: {fmtNum(e.totalYes + e.totalNo)} USDC ·{" "}
                            {e.status === "Open" ? (ended ? "ended" : timeLeft(e.endTime)) : e.status}
                          </div>
                        </div>
                        <Link href={`/markets/event/${eventSlug(e.id)}`} className="btn">
                          {e.status === "Open" && ended ? "Resolve market" : "View market"}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </section>
            </Reveal>
          )}
        </>
      )}
    </div>
  );
}
