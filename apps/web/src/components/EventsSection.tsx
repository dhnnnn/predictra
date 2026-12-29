"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { eventSlug } from "@/lib/slug";
import { fmtNum } from "@/lib/format";
import { isListableEvent } from "@/lib/protocol-stats";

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
 * Community events list: free-form yes/no questions with a parimutuel pool,
 * resolved by their creator with evidence. Each card links to the detail
 * page where the buy / exit-anytime / claim flow lives.
 */
export function EventsSection() {
  const [events, setEvents] = useState<EventMarket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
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
    };
    load();
    const t = setInterval(load, 30_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);

  if (loading) {
    return (
      <>
        <SectionHeading />
        <Reveal>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            Loading event markets…
          </p>
        </Reveal>
      </>
    );
  }

  const listable = events.filter((e) => isListableEvent(e, Date.now()));

  if (listable.length === 0) {
    // Nothing live — hide the whole Community Events block, heading included,
    // so the page doesn't advertise an empty section.
    return null;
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
    <>
      <SectionHeading />
      <div className="grid-2" aria-label="Event market list">
      {listable.map((event, i) => {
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
                <span className="pill pill-slate">Community</span>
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
                    Pool: {fmtNum(total(event))} USDC
                  </span>
                  <span style={{ color: "var(--bad, #c62828)" }}>NO {100 - pct}%</span>
                </div>
                <div className="prob-bar" style={{ height: "8px" }}>
                  <div className="prob-yes" style={{ width: `${pct}%` }} />
                  <div className="prob-no" style={{ width: `${100 - pct}%` }} />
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
                <span
                  className={event.status === "Open" ? "btn btn-primary" : "btn"}
                  style={{ fontSize: "0.85rem" }}
                >
                  {event.status === "Open"
                    ? "Trade YES / NO →"
                    : event.status === "Resolved"
                      ? `Settled: ${event.outcome ? "YES" : "NO"} →`
                      : "View market →"}
                </span>
              </div>
            </Link>
          </Reveal>
        );
      })}
    </div>
    </>
  );
}

/** Shared heading so the section is rendered only when events exist. */
function SectionHeading() {
  return (
    <Reveal>
      <div>
        <h2 className="h2" style={{ marginBottom: "0.15rem" }}>
          Community Events
        </h2>
        <p
          className="muted"
          style={{ margin: 0, fontSize: "0.9rem", marginBottom: "1.25rem" }}
        >
          Community YES/NO markets settled by the people who created them.
          Separate from oracle-settled hedging markets above.
        </p>
      </div>
    </Reveal>
  );
}
