"use client";

import { useState } from "react";
import { Reveal } from "@/components/Reveal";

const TABS = [
  { id: "trader", label: "I hedge risk" },
  { id: "oracle", label: "I run a market" },
  { id: "dev", label: "I build on-chain" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function TraderPanel() {
  return (
    <div className="persona-panel">
      <div className="persona-copy">
        <h3 className="h2" style={{ fontSize: "1.7rem" }}>
          Every hedge has odds you can read before you sign.
        </h3>
        <ul className="persona-list">
          <li>
            See the strike, the three oracle feeds, and the 500 bps tolerance
            before you put USDC in.
          </li>
          <li>
            Your payout comes from a parimutuel pool — the price you pay is the
            odds, set by other traders, not by a bookmaker.
          </li>
          <li>
            If an oracle deviates, the market pauses itself. You are never paid
            out on a price nobody verified.
          </li>
          <li>
            If consensus never returns, the contract refunds every participant
            automatically. One signature, nothing to file.
          </li>
        </ul>
        <a href="/markets/1" className="btn btn-primary">
          Open the demo market →
        </a>
      </div>

      <div className="browser-mockup">
        <div className="browser-bar">
          <span className="browser-dot" />
          <span className="browser-dot" />
          <span className="browser-dot" />
          <span className="browser-url mono">
            predicttra-market.vercel.app/markets/1
          </span>
        </div>
        <div className="browser-body">
          <div className="grid-2" style={{ gap: "0.8rem" }}>
            <div className="card">
              <div className="mono muted" style={{ fontSize: "0.75rem" }}>
                Market #1 · XLM / USD
              </div>
              <div style={{ fontWeight: 700, margin: "0.3rem 0" }}>
                XLM above $0.15 by Friday?
              </div>
              <div className="prob-bar">
                <div className="prob-yes" style={{ width: "68%" }} />
                <div className="prob-no" style={{ width: "32%" }} />
              </div>
              <div className="mono muted" style={{ fontSize: "0.72rem", marginTop: "0.4rem" }}>
                YES 68¢ · NO 32¢ · pool 412 USDC
              </div>
            </div>
            <div className="card" style={{ background: "var(--card-2)" }}>
              <div className="mono muted" style={{ fontSize: "0.75rem" }}>
                Oracle guard
              </div>
              <div className="mono" style={{ marginTop: "0.4rem", fontSize: "0.85rem", lineHeight: 1.7 }}>
                Reflector <span style={{ color: "var(--good)" }}>✓ $0.166</span>
                <br />
                RedStone <span style={{ color: "var(--good)" }}>✓ $0.164</span>
                <br />
                Chainlink <span style={{ color: "var(--bad)" }}>✗ $0.260</span>
              </div>
              <div className="pill pill-warn" style={{ marginTop: "0.5rem" }}>
                <span className="dot" /> breaker armed
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.9rem" }}>
            <button className="btn btn-primary" style={{ flex: 1 }}>
              Buy YES · 25 USDC
            </button>
            <button className="btn" style={{ flex: 1 }}>
              Buy NO · 25 USDC
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function OraclePanel() {
  return (
    <div className="persona-panel">
      <div className="persona-copy">
        <h3 className="h2" style={{ fontSize: "1.7rem" }}>
          Markets you run get a settlement nobody can argue with.
        </h3>
        <ul className="persona-list">
          <li>
            Declare the strike, the feed set, and the tolerance once — the
            contract holds you to exactly what you declared.
          </li>
          <li>
            Three independent oracles (Reflector, RedStone, Chainlink) must
            fall inside 500 bps before anything settles.
          </li>
          <li>
            A circuit breaker pauses resolution on deviation — disputes stop
            being your support queue and become contract state.
          </li>
          <li>
            If the dispute deadline passes, the contract refunds everyone
            without a support ticket.
          </li>
        </ul>
        <a href="/proof" className="btn btn-primary">
          Inspect the resolution proof →
        </a>
      </div>

      <div className="browser-mockup">
        <div className="browser-bar">
          <span className="browser-dot" />
          <span className="browser-dot" />
          <span className="browser-dot" />
          <span className="browser-url mono">
            predicttra-market.vercel.app/proof
          </span>
        </div>
        <div className="browser-body">
          <div className="card">
            <div className="mono muted" style={{ fontSize: "0.75rem" }}>
              Market #1 · resolution receipt
            </div>
            <div className="receipt-row mono" style={{ fontSize: "0.82rem" }}>
              <span>Median price</span>
              <span>$0.165</span>
            </div>
            <div className="receipt-row mono" style={{ fontSize: "0.82rem" }}>
              <span>Spread</span>
              <span>121 bps</span>
            </div>
            <div className="receipt-row mono" style={{ fontSize: "0.82rem" }}>
              <span>Outcome</span>
              <span>YES</span>
            </div>
            <div className="receipt-row mono" style={{ fontSize: "0.82rem" }}>
              <span>Proof</span>
              <span>0x4b62…a108 ↗</span>
            </div>
          </div>
          <div className="note mono" style={{ marginTop: "0.9rem", fontSize: "0.8rem" }}>
            Settled by the contract · not by us
          </div>
        </div>
      </div>
    </div>
  );
}

function DevPanel() {
  return (
    <div className="persona-panel">
      <div className="persona-copy">
        <h3 className="h2" style={{ fontSize: "1.7rem" }}>
          A Soroban contract you can read, with a client you can call.
        </h3>
        <ul className="persona-list">
          <li>
            One Rust contract: parimutuel pool, median settlement, circuit
            breaker, refund — all in Soroban SDK 30.
          </li>
          <li>
            A typed TypeScript SDK builds unsigned XDRs for every entrypoint:
            create, buy, resolve, claim, refund.
          </li>
          <li>
            Seven unit tests cover the breaker and refund paths — the rules the
            chain enforces are the rules we test.
          </li>
          <li>
            An indexer and REST API (ElysiaJS) expose markets, oracle state,
            and portfolio positions.
          </li>
        </ul>
        <a href="/proof" className="btn btn-primary">
          See the contract rules →
        </a>
      </div>

      <div className="browser-mockup">
        <div className="browser-bar">
          <span className="browser-dot" />
          <span className="browser-dot" />
          <span className="browser-dot" />
          <span className="browser-url mono">packages/sdk/src/index.ts</span>
        </div>
        <div className="browser-body">
          <pre className="code-block mono">{`const client = new PredictraClient(rpc, contractId);

// read — simulate, no signature
const m = await client.getMarket(1);

// write — unsigned XDR you sign anywhere
const xdr = await client.buildBuyPositionTx({
  marketId: 1,
  side: "YES",
  amount: 25_0000000,
});

await client.submitTransaction(signedXdr);`}</pre>
        </div>
      </div>
    </div>
  );
}

const PANELS: Record<TabId, () => React.ReactElement> = {
  trader: TraderPanel,
  oracle: OraclePanel,
  dev: DevPanel,
};

export function PersonaTabs() {
  const [tab, setTab] = useState<TabId>("trader");
  const Panel = PANELS[tab];

  return (
    <section className="persona" aria-label="Who Predictra is for">
      <Reveal>
        <div className="cmp-head">
          <h2 className="h1" style={{ fontSize: "clamp(1.9rem, 4vw, 3rem)" }}>
            One contract. Three
            <br />
            people who need it.
          </h2>
          <p className="lead">
            Traders get odds they control. Market runners get settlements
            nobody disputes. Developers get a contract and SDK they can read.
          </p>
        </div>
      </Reveal>

      <div className="seg persona-seg" role="tablist" aria-label="Personas">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            className={`seg-btn ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Panel />
    </section>
  );
}
