"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { STELLAR_CONFIG } from "@predictra/shared";
import { Reveal } from "@/components/Reveal";
import { useWallet, shortAddr } from "@/components/WalletProvider";
import { marketSlug } from "@/lib/slug";

const DEMO_POSITIONS = [
  {
    marketSlug: marketSlug(1),
    title: "XLM above $0.15 on Dec 28, 2026?",
    side: "YES",
    stake: 10,
    status: "Open",
  },
  {
    marketSlug: marketSlug(3),
    title: "BTC above $100,000 this week?",
    side: "NO",
    stake: 25,
    status: "Open",
  },
];

export default function PortfolioPage() {
  const { address, walletId, connect, disconnect } = useWallet();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (address && walletId) {
      setStatusMsg(`Connected via ${walletId}.`);
    }
  }, [address, walletId]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <Reveal>
        <section
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: "1rem",
                flexWrap: "wrap",
              }}
        >
          <div>
            <p className="eyebrow">Stellar Testnet · Wallet &amp; Positions</p>
            <h1 className="h1">Your hedges, on the record.</h1>
            <p className="lead">
              Connect a Stellar wallet to inspect your YES/NO positions, claim
              payouts after resolution, and watch the oracle consensus that
              settled each market.
            </p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", alignItems: "flex-end" }}>
            {address ? (
              <>
                <span className="mono" style={{ fontSize: "0.85rem" }}>
                  {shortAddr(address)}
                </span>
                <button
                  type="button"
                  className="btn"
                  onClick={() => void disconnect()}
                >
                  Disconnect
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void connect()}
              >
                Connect Wallet
              </button>
            )}
            {statusMsg && (
              <span className="muted" style={{ fontSize: "0.78rem" }}>
                {statusMsg}
              </span>
            )}
          </div>
        </section>
      </Reveal>

      {address ? (
        <Reveal delay={60}>
          <section className="card">
            <h2 className="h2" style={{ marginBottom: "1rem" }}>
              Positions
            </h2>
            <div className="list">
              {DEMO_POSITIONS.map((p) => (
                <div className="list-row" key={p.marketSlug}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{p.title}</div>
                    <div className="muted mono" style={{ fontSize: "0.8rem" }}>
                      {p.side} · {p.stake} USDC · {p.status}
                    </div>
                  </div>
                  <Link href={`/markets/${p.marketSlug}`} className="btn">
                    View market
                  </Link>
                </div>
              ))}
            </div>
            <p className="muted" style={{ fontSize: "0.8rem", marginTop: "1rem" }}>
              Live on-chain positions for <span className="mono">{shortAddr(address)}</span> appear
              here once the indexer has scanned your account ({STELLAR_CONFIG.networkPassphrase.split(";")[0]}).
            </p>
          </section>
        </Reveal>
      ) : (
        <Reveal delay={60}>
          <section className="card" style={{ textAlign: "center", padding: "3rem 1.5rem" }}>
            <p className="muted" style={{ marginBottom: "1rem" }}>
              Connect a Stellar wallet (Freighter, xBull, Lobstr, Hana, MetaMask
              Snaps…) to load your positions.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void connect()}
            >
              Connect Wallet
            </button>
          </section>
        </Reveal>
      )}
    </div>
  );
}
