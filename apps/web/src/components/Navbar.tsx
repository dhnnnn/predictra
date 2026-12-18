"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useWallet, shortAddr } from "@/components/WalletProvider";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/markets", label: "Markets" },
  { href: "/proof", label: "Proof" },
  { href: "/portfolio", label: "My Predictions" },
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
          <a
            href="https://github.com/dhnnnn/predictra"
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
            aria-label="Predictra on GitHub"
            title="View source on GitHub"
            style={{ padding: "0.3rem 0.55rem", display: "inline-flex", alignItems: "center" }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
            </svg>
          </a>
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
