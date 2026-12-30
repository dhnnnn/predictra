"use client";

import { useState } from "react";

const MARKET_ID = process.env.NEXT_PUBLIC_MARKET_CONTRACT_ID ?? "";
const USDC_ID = process.env.NEXT_PUBLIC_USDC_CONTRACT_ID ?? "";
const ORACLE_ID = process.env.NEXT_PUBLIC_MOCK_ORACLE_CONTRACT_ID ?? "";

const DEPLOYED = [
  {
    name: "predictra-market",
    desc: "Parimutuel binary markets · circuit breaker · refunds",
    id: MARKET_ID,
  },
  {
    name: "Testnet USDC (SAC)",
    desc: "Settlement token · issuer-scoped testnet asset",
    id: USDC_ID,
  },
  {
    name: "mock-oracle",
    desc: "Demo price feed with set_price for breaker simulation",
    id: ORACLE_ID,
  },
];

function shorten(id: string): string {
  return id.length > 16 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

export function DeployedContracts() {
  const [copied, setCopied] = useState<string | null>(null);

  if (!MARKET_ID) return null;

  const copy = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // clipboard unavailable (permissions / http) — ignore
    }
  };

  return (
    <section className="card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "0.75rem",
          marginBottom: "1rem",
        }}
      >
        <div>
          <h2 className="h2" style={{ marginBottom: "0.15rem" }}>
            Live on Stellar Testnet
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: "0.875rem" }}>
            Deployed with stellar-cli v30.1.0 — real contract instances. The
            oracle entry is an honest mock feed used to demonstrate the
            circuit breaker on Testnet.
          </p>
        </div>
        <span className="pill pill-good">
          <span className="dot live" />
          Deployed
        </span>
      </div>

      <div className="list">
        {DEPLOYED.map((c) => (
          <div className="list-row" key={c.name}>
            <div style={{ minWidth: 0 }}>
              <div className="mono" style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                {c.name}
              </div>
              <div className="muted" style={{ fontSize: "0.8rem" }}>
                {c.desc}
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                flexShrink: 0,
              }}
            >
              <a
                href={`https://stellar.expert/explorer/testnet/contract/${c.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mono id-link"
                style={{ fontSize: "0.82rem" }}
                title={`View ${c.id} on Stellar Expert testnet`}
              >
                {shorten(c.id)} ↗
              </a>
              <button
                type="button"
                className="mono id-copy"
                onClick={() => copy(c.id)}
                aria-label={`Copy full ${c.name} contract ID`}
              >
                {copied === c.id ? "copied ✓" : "copy"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
