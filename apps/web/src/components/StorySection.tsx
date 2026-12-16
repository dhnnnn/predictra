"use client";

import { StoryScroller } from "@/components/StoryScroller";
import { Reveal } from "@/components/Reveal";

function PhoneNotifs() {
  return (
    <div className="phone">
      <div className="phone-notch" />
      <div className="phone-caption">Tuesday · market end</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
        <div className="notif notif-danger">
          <div className="notif-header">
            <span>Oracle · Chainlink</span>
            <span>09:02</span>
          </div>
          <div>
            Reading <strong>DEVIATED</strong>: $0.26 vs median $0.165. Spread
            14,994 bps exceeds 500 bps tolerance.
          </div>
        </div>
        <div className="notif notif-danger" style={{ animationDelay: "180ms" }}>
          <div className="notif-header">
            <span>Circuit Breaker</span>
            <span>09:03</span>
          </div>
          <div>
            Market <strong>PAUSED</strong>: resolution halted, funds locked
            pending oracle consensus.
          </div>
        </div>
        <div className="notif notif-success" style={{ animationDelay: "360ms" }}>
          <div className="notif-header">
            <span>Predictra</span>
            <span>09:06</span>
          </div>
          <div>
            Consensus restored (121 bps). Median $0.165 ≥ strike $0.15 →{" "}
            <strong className="ok">YES wins</strong>. Payout claimed.{" "}
            <a href="/proof" style={{ textDecoration: "underline" }}>
              tx ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeclineCards() {
  return (
    <div className="card-stack">
      <div className="decline-card">
        <div className="mono muted" style={{ fontSize: "0.75rem" }}>
          Price feed · Unverified node
        </div>
        <div className="mono" style={{ fontSize: "1.15rem", fontWeight: 600 }}>
          $0.2610
        </div>
        <div className="mono muted" style={{ fontSize: "0.72rem" }}>
          stale · 12 min old
        </div>
        <div className="decline-stamp">deviated</div>
      </div>
      <div className="decline-card">
        <div className="mono muted" style={{ fontSize: "0.75rem" }}>
          Price feed · Flash crash
        </div>
        <div className="mono" style={{ fontSize: "1.15rem", fontWeight: 600 }}>
          $0.0320
        </div>
        <div className="mono muted" style={{ fontSize: "0.72rem" }}>
          liquidity wick · 3 sec old
        </div>
        <div className="decline-stamp">deviated</div>
      </div>
      <div className="decline-card">
        <div className="mono muted" style={{ fontSize: "0.75rem" }}>
          Price feed · Manipulated
        </div>
        <div className="mono" style={{ fontSize: "1.15rem", fontWeight: 600 }}>
          $0.0900
        </div>
        <div className="mono muted" style={{ fontSize: "0.72rem" }}>
          spoofed · 40 sec old
        </div>
        <div className="decline-stamp">deviated</div>
      </div>
    </div>
  );
}

function Diagram() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div>
        <div className="chain">
          <span className="chain-box">Traders</span>
          <span className="chain-arrow">→</span>
          <span className="chain-box">Market</span>
          <span className="chain-arrow">→</span>
          <span className="chain-box danger">One oracle</span>
          <span className="chain-arrow">→</span>
          <span className="chain-box danger">can decide</span>
          <span className="chain-arrow">→</span>
          <span className="chain-box">Payout</span>
        </div>
        <p className="chain-caption">
          Typical prediction market: one feed, one point of failure.
        </p>
      </div>

      <div>
        <div className="chain">
          <span className="chain-box">Traders</span>
          <span className="chain-arrow">→</span>
          <span className="chain-box dark">Predictra contract</span>
          <span className="chain-arrow">→</span>
          <span className="chain-box">Median of 3</span>
          <span className="chain-arrow">→</span>
          <span className="chain-box">Payout</span>
        </div>
        <p className="chain-caption">
          Predictra: Reflector, RedStone &amp; Chainlink agree, or nobody wins.
        </p>
      </div>

      <div className="note">
        On Testnet? You need none of this trust: simulate a deviating oracle
        from the market page and watch the breaker trip.
      </div>
    </div>
  );
}

function Receipt() {
  return (
    <div className="receipt">
      <h3>RESOLUTION ORDER</h3>
      <div className="receipt-sub">
        Predictra · Testnet USDC · market #1
      </div>

      <div className="receipt-row">
        <span>Asset</span>
        <span>XLM / USD</span>
      </div>
      <div className="receipt-row">
        <span>Strike</span>
        <span>$0.15</span>
      </div>
      <div className="receipt-row">
        <span>Oracles</span>
        <span>3 feeds</span>
      </div>
      <div className="receipt-row">
        <span>Max spread</span>
        <span>500 bps</span>
      </div>

      <div className="receipt-sep" />

      <div className="receipt-row">
        <span>Median price</span>
        <span>$0.165</span>
      </div>
      <div className="receipt-row">
        <span>Spread</span>
        <span>121 bps</span>
      </div>
      <div className="receipt-row">
        <span>Outcome</span>
        <span>YES</span>
      </div>

      <div className="receipt-sep" />

      <div className="receipt-row">
        <span>Resolution proof</span>
        <a href="/proof" className="receipt-link">
          0x4b62…a108 ↗
        </a>
      </div>

      <div className="stamp-signed">
        Settled
        <br />
        enforced on chain
      </div>
    </div>
  );
}

function BotMockup() {
  return (
    <div className="bot-mockup">
      <div className="bot-header">
        <div className="bot-avatar">P</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: "0.9rem" }}>Predictra</div>
          <div className="mono muted" style={{ fontSize: "0.75rem" }}>
            @predictra_guard
          </div>
        </div>
      </div>
      <div className="bot-body">
        <div className="bot-msg">
          <div className="bot-msg-title">Resolution paused</div>
          <div>
            Chainlink deviated to $0.26 (14,994 bps &gt; 500 bps). Market is in
            Disputed status while other feeds hold the median.
          </div>
          <span className="bot-msg-btn">View breaker state</span>
        </div>
        <div className="bot-msg">
          <div className="bot-msg-title">Consensus restored</div>
          <div>
            Median $0.165 ≥ strike $0.15 → YES. Winners can now claim the
            parimutuel pool.
          </div>
          <span className="bot-msg-btn">On-chain proof ↗</span>
        </div>
        <div className="bot-msg-user">/status</div>
        <div className="bot-msg mono" style={{ fontSize: "0.8rem" }}>
          #1 XLM above $0.15? 3/3 oracles live, 121 bps spread, Resolved.
        </div>
      </div>
    </div>
  );
}

export function StorySection() {
  const steps = [
    {
      eyebrow: "01",
      title: "Markets settle on a price. What if that price lies?",
      paragraphs: [
        "Every prediction market ends the same way: someone reads a price and decides who gets paid. On most platforms that someone is a single oracle feed.",
        "If that feed is stale, crashes, or gets manipulated, the wrong side wins — and everyone's hedge is worthless.",
      ],
      mood: "confused" as const,
      caption: "One oracle decides everything?",
      visual: <DeclineCards />,
    },
    {
      eyebrow: "02",
      title: "One bad feed can switch off your hedge.",
      paragraphs: [
        "Exchanges wick. Nodes go stale. Feeds get spoofed during exactly the volatile moments you bought protection for.",
        "A single-source market treats all of these as truth. There was money on your position — the feed just couldn't see it.",
      ],
      mood: "concerned" as const,
      caption: "Unlink every hedge from that feed?",
      visual: <PhoneNotifs />,
    },
    {
      eyebrow: "03",
      title: "So Predictra takes the single oracle out of settlement.",
      paragraphs: [
        "Every market reads three independent feeds: Reflector, RedStone, and Chainlink. The contract settles on the median — not on any one voice.",
        "In between is a contract, not a trusted price API, so there is nothing for anyone to quietly switch off.",
      ],
      mood: "neutral" as const,
      caption: "Median of three, not a single feed?",
      visual: <Diagram />,
    },
    {
      eyebrow: "04",
      title: "You sign once, and can read what settles you.",
      paragraphs: [
        "Each market fixes its strike, its oracle set, and its spread tolerance up front. The resolution order is enforced by Soroban, verifiable on Stellar Expert.",
        "The contract holds the market to exactly that: median of the declared feeds, or nobody gets paid.",
      ],
      mood: "neutral" as const,
      caption: "Strike, feeds, tolerance. Okay.",
      visual: <Receipt />,
    },
    {
      eyebrow: "05",
      title: "If oracles disagree, it pauses — and tells you first.",
      paragraphs: [
        "Before settling, Predictra checks the spread between feeds. Above 500 bps, the circuit breaker trips and the market enters Disputed status.",
        "If consensus never returns before the dispute deadline, every participant gets a full refund. From that block on, the chain refuses any payout.",
      ],
      mood: "happy" as const,
      caption: "It paused. I didn't do anything.",
      visual: <BotMockup />,
    },
  ];

  return (
    <section className="shell" id="story">
      <div className="story-intro">
        <p className="hero3-kicker">Why Predictra · Multi-oracle settlement</p>
        <h2 className="h1" style={{ fontSize: "clamp(1.9rem, 4vw, 3rem)" }}>
          One bad price feed shouldn&apos;t decide your hedge.
        </h2>
        <div className="byline">
          <span className="avatar">P</span>
          <span>
            <b>Predictra</b>
            <span>Market #1 · every event below happened on Stellar Testnet</span>
          </span>
        </div>
      </div>
      <StoryScroller steps={steps} />
    </section>
  );
}
