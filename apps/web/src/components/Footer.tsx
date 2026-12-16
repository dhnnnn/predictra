import Link from "next/link";
import Image from "next/image";

const COLUMNS = [
  {
    heading: "Use",
    links: [
      { label: "Demo market #1", href: "/markets/17wdrqp" },
      { label: "All markets", href: "/" },
      { label: "My portfolio", href: "/portfolio" },
    ],
  },
  {
    heading: "Build",
    links: [
      {
        label: "Contract source",
        href: "https://github.com/dhnnnn/predictra/tree/main/packages/contracts/market",
      },
      {
        label: "TypeScript SDK",
        href: "https://github.com/dhnnnn/predictra/tree/main/packages/sdk",
      },
      {
        label: "REST API",
        href: "https://github.com/dhnnnn/predictra/tree/main/apps/api",
      },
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
      <div className="shell">
        <div className="cols">
          <div>
            <Link href="/" className="brand">
              <Image
                src="/logo.png"
                alt="Predictra logo"
                width={30}
                height={30}
                className="brand-logo"
              />
              Predictra
            </Link>
            <p style={{ maxWidth: 300 }}>
              Binary risk hedging on Stellar, settled by the median of three
              oracles. Markets resolve by the contract, warn first, and refund
              when oracles can&apos;t agree. Enforced on Soroban.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <div key={col.heading}>
              <h4>{col.heading}</h4>
              {col.links.map((l) =>
                l.href.startsWith("http") ? (
                  <a
                    key={l.label}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {l.label}
                  </a>
                ) : (
                  <Link key={l.label} href={l.href}>
                    {l.label}
                  </Link>
                ),
              )}
            </div>
          ))}
        </div>
        <div className="base">
          <span>Stellar Testnet · Testnet USDC only · not audited</span>
          <span>MIT · Built for Stellar Hacks: Full Orbit</span>
        </div>
      </div>
    </footer>
  );
}
