"use client";

import { useEffect, useMemo, useState } from "react";

export interface HistoryPoint {
  t: number;
  yes: number;
  no: number;
}

interface Props {
  kind: "market" | "event";
  id: number;
  /** Current implied YES probability, used until history has samples. */
  currentYes: number;
}

const W = 600;
const H = 170;
const PAD = { top: 14, right: 44, bottom: 24, left: 8 };

function timeLabel(ts: number): string {
  return new Date(ts).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** YES/NO probability over time (indexer samples every minute). */
export function ProbabilityChart({ kind, id, currentYes }: Props) {
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loaded, setLoaded] = useState(false);
  // Charts use wall-clock timestamps, so they are only rendered after mount.
  // Rendering them during SSR would emit server-clock text that cannot match
  // the client and trips React hydration error #418.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (document.visibilityState !== "visible") return;
      fetch(`/api/history/${kind}/${id}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { points?: HistoryPoint[] } | null) => {
          if (cancelled) return;
          setPoints(Array.isArray(d?.points) ? d.points : []);
          setLoaded(true);
        })
        .catch(() => {
          if (!cancelled) setLoaded(true);
        });
    };
    load();
    const t = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [kind, id]);

  const series = useMemo(() => {
    if (!mounted) return [];
    const now = Date.now();
    const live: HistoryPoint = {
      t: now,
      yes: currentYes,
      no: Math.round((100 - currentYes) * 10) / 10,
    };
    if (points.length >= 2) {
      const prev = points[points.length - 1];
      // Append the live probability so a trade shows up immediately instead
      // of waiting for the indexer's next one-minute sample.
      return Math.abs(prev.yes - currentYes) < 0.05 ? points : [...points, live];
    }
    // No history yet: draw a flat line at the current probability so the
    // chart is never empty while samples accumulate.
    return [
      { t: now - 3_600_000, yes: currentYes, no: 100 - currentYes },
      live,
    ];
  }, [points, currentYes, mounted]);

  if (series.length === 0) {
    return (
      <div
        className="card-soft"
        style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}
      >
        <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>
          Probability over time
        </span>
        <div
          className="muted mono"
          style={{ height: H, display: "flex", alignItems: "center", fontSize: "0.8rem" }}
        >
          Loading history…
        </div>
      </div>
    );
  }

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const t0 = series[0].t;
  const t1 = series[series.length - 1].t;
  const x = (t: number) =>
    PAD.left + (t1 === t0 ? innerW : ((t - t0) / (t1 - t0)) * innerW);
  const y = (pct: number) => PAD.top + innerH - (pct / 100) * innerH;

  const path = (pick: (p: HistoryPoint) => number) =>
    series
      .map((p, i) => `${i === 0 ? "M" : "L"}${x(p.t).toFixed(1)},${y(pick(p)).toFixed(1)}`)
      .join(" ");

  const last = series[series.length - 1];
  const first = series[0];

  return (
    <div className="card-soft" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "0.85rem", fontWeight: 700 }}>
          Probability over time
        </span>
        <span className="mono" style={{ fontSize: "0.78rem" }}>
          <span style={{ color: "var(--good)", fontWeight: 700 }}>YES {currentYes}%</span>
          <span className="muted"> · </span>
          <span style={{ color: "var(--bad)", fontWeight: 700 }}>
            NO {Math.round((100 - currentYes) * 10) / 10}%
          </span>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="YES and NO probability history"
        style={{ display: "block" }}
      >
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(g)}
              y2={y(g)}
              stroke="var(--line)"
              strokeDasharray={g === 0 || g === 100 ? "0" : "3 4"}
            />
            <text
              x={W - PAD.right + 6}
              y={y(g) + 4}
              fontSize="10"
              fill="var(--muted, #777)"
              fontFamily="var(--font-mono, monospace)"
            >
              {g}%
            </text>
          </g>
        ))}
        <path d={path((p) => p.no)} fill="none" stroke="var(--bad)" strokeWidth="2" />
        <path d={path((p) => p.yes)} fill="none" stroke="var(--good)" strokeWidth="2" />
        <circle cx={x(last.t)} cy={y(last.yes)} r="3" fill="var(--good)" />
        <circle cx={x(last.t)} cy={y(last.no)} r="3" fill="var(--bad)" />
        <text
          x={PAD.left}
          y={H - 6}
          fontSize="10"
          fill="var(--muted, #777)"
          fontFamily="var(--font-mono, monospace)"
        >
          {timeLabel(first.t)}
        </text>
        <text
          x={W - PAD.right}
          y={H - 6}
          fontSize="10"
          textAnchor="end"
          fill="var(--muted, #777)"
          fontFamily="var(--font-mono, monospace)"
        >
          {timeLabel(last.t)}
        </text>
      </svg>
      <span className="muted" style={{ fontSize: "0.72rem" }}>
        {points.length >= 2
          ? `${points.length} samples · every ~1 min`
          : loaded
            ? "Collecting samples — history builds up as the market lives."
            : "Loading history…"}
      </span>
    </div>
  );
}