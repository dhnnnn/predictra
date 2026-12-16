import { Reveal } from "@/components/Reveal";

const COLUMNS = ["Single oracle", "Manual committee", "Predictra"];

const ROWS: Array<{
  label: string;
  values: Array<boolean | "na">;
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
    return <span>—</span>;
  }
  return value ? <span className="yes">✓</span> : <span className="no">✗</span>;
}

export function CompareTable() {
  return (
    <section className="band" aria-label="Comparison">
      <div className="shell">
        <Reveal>
          <div className="section-head">
            <h2 className="h1" style={{ fontSize: "clamp(1.9rem, 4vw, 3rem)" }}>
              Four ways a hedge gets settled. One keeps its word.
            </h2>
            <p>
              How prediction markets settle today, against what a hedged
              position actually needs. Predictra is the only column enforced by
              the chain itself.
            </p>
          </div>
        </Reveal>
        <p className="swipe-hint">Swipe the table →</p>
        <div className="table-wrap">
          <table className="compare">
            <thead>
              <tr>
                <th aria-label="Criterion" />
                {COLUMNS.map((c) => (
                  <th key={c} className={c === "Predictra" ? "me" : ""}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {row.values.map((v, i) => (
                    <td
                      key={i}
                      className={`${
                        i === row.values.length - 1 ? "me " : ""
                      }${v === true ? "yes" : v === false ? "no" : ""}`}
                    >
                      <Mark value={v} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
