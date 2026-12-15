"use client";

import { useState } from "react";
import Link from "next/link";
import { STELLAR_CONFIG } from "@predictra/shared";
import { Reveal } from "@/components/Reveal";

const DEMO_POSITIONS = [
  {
    marketId: 1,
    title: "XLM above $0.15 on Dec 28, 2026?",
    side: "YES",
    stake: 10,
    status: "Open",
  },
  {
    marketId: 3,
    title: "BTC above $100,000 this week?",
    side: "NO",
    stake: 25,
    status: "Open",
  },
];

export default function PortfolioPage() {
  const [address, setAddress] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const connectWallet = async () => {
    try {
      const freighter = (
        window as unknown as {
          freighterApi?: {
            requestAccess?: () => Promise<{ address?: string }>;
          };
        }
      ).freighterApi;

      if (freighter?.requestAccess) {
        const res = await freighter.requestAccess();
        if (res.address) {
          setAddress(res.address);
          setStatusMsg("Connected via Freighter.");
          return;
        }
      }
      setAddress("GDEMO...PREDICTRA7XLM");
      setStatusMsg(
        "Freighter extension not detected; using Testnet demo address."
      );
    } catch {
      setAddress("GDEMO...PREDICTRA7XLM");
      setStatusMsg("Using Testnet demo address.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <Reveal>
        <section
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <p className="eyebrow">Stellar Testnet · Wallet &amp; Positions</p>
            <h1 className="h1" style={{ marginBottom: "0.4rem" }}>
              Portfolio
            </h1>
            <p className="lead">
              Track active binary hedging positions, claimable payouts, and
              dispute refunds.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={connectWallet}>
            {address ? `Connected: ${address.slice(0, 8)}...` : "Connect Freighter"}
          </button>
        </section>
      </Reveal>

      {statusMsg && (
        <Reveal>
          <div className="note mono">{statusMsg}</div>
        </Reveal>
      )}

      <Reveal delay={60}>
        <section className="card">
          <h2 className="h2" style={{ marginBottom: "0.85rem" }}>
            Active Positions
          </h2>
          <div className="list">
            {DEMO_POSITIONS.map((pos) => (
              <div key={pos.marketId} className="list-row">
                <div>
                  <Link
                    href={`/markets/${pos.marketId}`}
                    style={{ fontWeight: 600 }}
                  >
                    {pos.title}
                  </Link>
                  <div className="muted mono" style={{ fontSize: "0.8rem" }}>
                    Side: {pos.side} · Stake: {pos.stake} USDC
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span className="pill pill-good">{pos.status}</span>
                  <Link href={`/markets/${pos.marketId}`} className="btn">
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal delay={100}>
        <section className="card-soft">
          <h3 className="h3">Need Testnet XLM or USDC?</h3>
          <p className="muted" style={{ margin: "0 0 0.75rem", fontSize: "0.875rem" }}>
            Fund your Stellar Testnet account via Friendbot or inspect transactions
            on Stellar Expert.
          </p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <a
              href="https://laboratory.stellar.org/#account-creator?network=test"
              target="_blank"
              rel="noreferrer"
              className="btn"
            >
              Stellar Testnet Faucet ↗
            </a>
            <a
              href={STELLAR_CONFIG.explorerTxUrl}
              target="_blank"
              rel="noreferrer"
              className="btn"
            >
              Stellar Expert Testnet ↗
            </a>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
