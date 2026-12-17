"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useWallet, shortAddr } from "@/components/WalletProvider";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/markets", label: "Markets" },
  { href: "/proof", label: "Proof" },
  { href: "/portfolio", label: "Portfolio" },
];

export function Navbar() {
  const pathname = usePathname();
  const { address, connecting, connect, disconnect } = useWallet();

  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <Link href="/" className="brand">
          <Image
            src="/logo.png"
            alt="Predictra logo"
            width={34}
            height={34}
            className="brand-logo"
            priority
          />
          <span>Predictra</span>
        </Link>

        <nav className="nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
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
          {address ? (
            <button
              type="button"
              className="btn"
              onClick={() => void disconnect()}
              title="Click to disconnect"
            >
              {shortAddr(address)}
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={() => void connect()}
              disabled={connecting}
            >
              {connecting ? "Connecting…" : "Connect Wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
