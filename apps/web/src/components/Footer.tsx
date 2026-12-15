import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div className="shell footer-inner">
        <div>
          <strong style={{ color: "var(--ink)" }}>Predictra</strong> · Stellar
          Testnet (Protocol 30) · Multi-Oracle Median + Circuit Breaker
        </div>
        <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <Link href="/" className="muted">
            Markets
          </Link>
          <Link href="/proof" className="muted">
            On-Chain Proof
          </Link>
          <Link href="/portfolio" className="muted">
            Portfolio
          </Link>
        </div>
      </div>
    </footer>
  );
}
