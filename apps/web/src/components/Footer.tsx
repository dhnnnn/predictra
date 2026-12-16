import Link from "next/link";

const COLUMNS = [
  {
    heading: "Use",
    links: [
      { label: "Demo market #1", href: "/markets/1" },
      { label: "All markets", href: "/" },
      { label: "My portfolio", href: "/portfolio" },
    ],
  },
  {
    heading: "Build",
    links: [
      { label: "Contract source", href: "https://github.com/dhnnnn/predictra/tree/main/packages/contracts/market" },
      { label: "TypeScript SDK", href: "https://github.com/dhnnnn/predictra/tree/main/packages/sdk" },
      { label: "REST API", href: "https://github.com/dhnnnn/predictra/tree/main/apps/api" },
    ],
  },
  {
    heading: "Check it",
    links: [
      { label: "On-chain proof", href: "/proof" },
      { label: "What the contract enforces", href: "/#rules" },
      { label: "Source on GitHub", href: "https://github.com/dhnnnn/predictra" },
    ],
  },
];
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-cta">
        <h2 className="h1" style={{ fontSize: "clamp(2rem, 4.5vw, 3.2rem)", textAlign: "center" }}>
          Sign one transaction.
          <br />
          The chain settles the rest.
        </h2>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap", marginTop: "1.5rem" }}>
          <Link href="/markets/1" className="btn btn-primary">
            Open the demo market →
          </Link>
          <Link href="/proof" className="btn">
            Inspect the resolution proof
          </Link>
        </div>
      </div>

      <div className="shell footer-cols">
        <div className="footer-brand">
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="brand-mark">P</span>
            <strong style={{ fontSize: "1.05rem" }}>Predictra</strong>
          </div>
          <p className="faint" style={{ maxWidth: "34ch", margin: "0.8rem 0 0" }}>
            Binary risk hedging on Stellar, settled by the median of three
            oracles. Markets resolve by the contract, warn first, and refund
            when oracles can&apos;t agree. Enforced on Soroban, Protocol 30
            &ldquo;Bell&rdquo;.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.heading} className="footer-col">
            <div className="footer-heading">{col.heading}</div>
            {col.links.map((l) =>
              l.href.startsWith("http") ? (
                <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="footer-link">
                  {l.label}
                </a>
              ) : (
                <Link key={l.label} href={l.href} className="footer-link">
                  {l.label}
                </Link>
              ),
            )}
          </div>
        ))}
      </div>

      <div className="shell footer-bottom">
        <span className="faint">
          Stellar Testnet · Testnet USDC only · not audited
        </span>
        <span className="faint">
          MIT · Built for Stellar Hacks: Full Orbit
        </span>
      </div>
    </footer>
  );
}
