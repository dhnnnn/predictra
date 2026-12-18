"use client";

import { useMemo, useState } from "react";
import type { MarketCategory } from "@predictra/shared";
import type { MarketWithProbability } from "@/lib/api";
import { MarketCard } from "@/components/MarketCard";
import { Reveal } from "@/components/Reveal";
import { CreateMarketModal } from "@/components/CreateMarketModal";
import { EventsSection } from "@/components/EventsSection";
import { useWallet } from "@/components/WalletProvider";
import { fmtNum } from "@/lib/format";

const CATEGORIES: Array<"All" | MarketCategory> = [
  "All",
  "Crypto",
  "FX",
  "Commodity",
];

export function MarketsClient({
  markets,
  eventCount,
}: {
  markets: MarketWithProbability[];
  eventCount: number;
}) {
  const [category, setCategory] = useState<"All" | MarketCategory>("All");
  const [createOpen, setCreateOpen] = useState(false);
  const { address, connect, connecting } = useWallet();

  const filtered = useMemo(() => {
    if (category === "All") return markets;
    return markets.filter((m) => m.category === category);
  }, [markets, category]);

  const totalTvl = useMemo(
    () => markets.reduce((acc, m) => acc + m.probability.totalPool, 0),
    [markets]
  );

  const disputedCount = useMemo(
    () => markets.filter((m) => m.status === "Disputed").length,
    [markets]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      <Reveal delay={40}>
        <section className="grid-4" aria-label="Protocol overview">
          <div className="card">
            <div className="kpi-label">Active Markets</div>
            <div className="kpi-value">{markets.length + eventCount}</div>
            <div className="kpi-sub">Hedging + event pools</div>
          </div>
          <div className="card">
            <div className="kpi-label">Total Pool TVL</div>
            <div className="kpi-value">${fmtNum(totalTvl)}</div>
            <div className="kpi-sub">Testnet USDC settled</div>
          </div>
          <div className="card">
            <div className="kpi-label">Oracles Online</div>
            <div className="kpi-value">3 / 3</div>
            <div className="kpi-sub">Reflector · RedStone · Chainlink</div>
          </div>
          <div className="card">
            <div className="kpi-label">Circuit Breakers</div>
            <div className="kpi-value">{disputedCount}</div>
            <div className="kpi-sub">Max spread tolerance: 500 bps</div>
          </div>
        </section>
      </Reveal>

      <Reveal delay={80}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <h2 className="h2" style={{ marginBottom: "0.15rem" }}>
              Hedging Markets
            </h2>
            <p className="muted" style={{ margin: 0, fontSize: "0.9rem" }}>
              Pick a market to inspect live multi-oracle feeds and trade YES / NO.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
              flexWrap: "wrap",
            }}
          >
            <div className="seg" role="tablist" aria-label="Filter by category">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  className={`seg-btn ${category === cat ? "active" : ""}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (!address) void connect();
                else setCreateOpen(true);
              }}
              disabled={connecting}
            >
              {address ? "+ Create Market" : "Connect Wallet to Create"}
            </button>
          </div>
        </div>
      </Reveal>

      <section className="grid-2" aria-label="Market list">
        {filtered.map((market, i) => (
          <Reveal key={market.id} delay={i * 60}>
            <MarketCard market={market} />
          </Reveal>
        ))}
      </section>

      <Reveal>
        <div>
          <h2 className="h2" style={{ marginBottom: "0.15rem" }}>
            Event Markets
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: "0.9rem", marginBottom: "1.25rem" }}>
            Polymarket-style: any yes/no question, resolved by its creator.
          </p>
        </div>
      </Reveal>
      <EventsSection />

      <CreateMarketModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        walletAddress={address}
        onConnectNeeded={() => void connect()}
      />
    </div>
  );
}
