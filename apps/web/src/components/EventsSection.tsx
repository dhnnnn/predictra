"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { eventSlug } from "@/lib/slug";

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
 * Polymarket-style event markets list: free-form yes/no questions with a
 * parimutuel pool. Each card links to the full detail page where the
 * buy / exit-anytime / claim flow lives — same pattern as hedging markets.
 */
export function EventsSection() {
  const [events, setEvents] = useState<EventMarket[]>([]);
  const [loading, setLoading] = useState(true);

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

  const timeLeft = (e: EventMarket) => {
    const secs = e.endTime - Math.floor(Date.now() / 1000);
    if (secs <= 0) return "ended";
    const d = Math.floor(secs / 86400);
    const h = Math.floor((secs % 86400) / 3600);
    return d > 0 ? `${d}d ${h}h left` : `${h}h left`;
  };

  return (
    <div className="grid-2" aria-label="Event market list">
      {events.map((event, i) => {
        const pct = yesPct(event);
        const ended = event.status !== "Open";
        return (
          <Reveal key={event.id} delay={i * 50}>
            <Link
              href={`/markets/event/${eventSlug(event.id)}`}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.75rem",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <span className="pill">Event #{event.id}</span>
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
                  <span className="muted mono">
                    Pool: {total(event).toLocaleString()} USDC
                  </span>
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
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span className="muted mono" style={{ fontSize: "0.82rem" }}>
                  {ended ? event.status : timeLeft(event)}
                </span>
                <span className="btn btn-primary" style={{ fontSize: "0.85rem" }}>
                  Trade YES / NO →
                </span>
              </div>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}
