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

/** YES/NO probability over time (indexer samples every ~5 minutes). */
export function ProbabilityChart({ kind, id, currentYes }: Props) {
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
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
    load();
    const t = setInterval(load, 60_000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [kind, id]);

  const series = useMemo(() => {
    if (points.length >= 2) return points;
    // No history yet: draw a flat line at the current probability so the
    // chart is never empty while samples accumulate.
    const now = Date.now();
    return [
      { t: now - 3_600_000, yes: currentYes, no: 100 - currentYes },
      { t: now, yes: currentYes, no: 100 - currentYes },
    ];
  }, [points, currentYes]);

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
          <span style={{ color: "var(--good)", fontWeight: 700 }}>YES {last.yes}%</span>
          <span className="muted"> · </span>
          <span style={{ color: "var(--bad)", fontWeight: 700 }}>NO {last.no}%</span>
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
          ? `${points.length} samples · every ~5 min`
          : loaded
            ? "Collecting samples — history builds up as the market lives."
            : "Loading history…"}
      </span>
    </div>
  );
}