"use client";

import { Reveal } from "@/components/Reveal";

const COLUMNS = ["Single oracle", "Manual committee", "Predictra"];

const ROWS: Array<{
  label: string;
  values: Array<boolean | "na">;
  note?: string;
}> = [
  {
    label: "Settles on a price nobody can quietly change",
    values: [false, true, true],
  },
  {
    label: "Resolves even when one feed is stale or spoofed",
    values: [false, "na", true],
  },
  {
    label: "Pauses itself when oracles disagree",
    values: [false, "na", true],
  },
  {
    label: "Proof of every resolution on Stellar Expert",
    values: [false, false, true],
  },
  {
    label: "Refunds everyone if consensus never returns",
    values: [false, false, true],
  },
];

function Mark({ value }: { value: boolean | "na" }) {
  if (value === "na") {
    return <span className="cmp-mark cmp-na">—</span>;
  }
  return value ? (
    <span className="cmp-mark cmp-yes">✓</span>
  ) : (
    <span className="cmp-mark cmp-no">✗</span>
  );
}

export function CompareTable() {
  return (
    <section className="cmp" aria-label="Comparison">
      <Reveal>
        <div className="cmp-head">
          <h2 className="h1" style={{ fontSize: "clamp(1.9rem, 4vw, 3rem)" }}>
            Four ways a hedge gets
            <br />
            settled. One keeps its word.
          </h2>
          <p className="lead">
            How prediction markets settle today, against what a hedged position
            actually needs. Predictra is the only column enforced by the chain
            itself.
          </p>
        </div>

        <div className="cmp-table-wrap">
          <table className="cmp-table">
            <thead>
              <tr>
                <th aria-label="Criterion" />
                {COLUMNS.map((c) => (
                  <th key={c} className={c === "Predictra" ? "cmp-last" : ""}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label}>
                  <td className="cmp-label">{row.label}</td>
                  {row.values.map((v, i) => (
                    <td
                      key={i}
                      className={i === row.values.length - 1 ? "cmp-last" : ""}
                    >
                      <Mark value={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Reveal>
    </section>
  );
}
