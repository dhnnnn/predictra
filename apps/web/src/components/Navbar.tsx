"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";

const NAV_ITEMS = [
  { href: "/", label: "Markets" },
  { href: "/proof", label: "Proof" },
  { href: "/portfolio", label: "Portfolio" },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <Link href="/" className="brand">
          <Image
            src="/logo.png"
            alt="Predictra logo"
            width={26}
            height={26}
            className="brand-logo"
            priority
          />
          <span>Predictra</span>
        </Link>

        <nav className="nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/markets")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${active ? "active" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="topbar-actions">
          <span className="pill pill-good">
            <span className="dot live" />
            Testnet
          </span>
          <Link href="/portfolio" className="btn">
            Connect Wallet
          </Link>
        </div>
      </div>
    </header>
  );
}
