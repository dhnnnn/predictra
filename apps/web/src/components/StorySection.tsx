"use client";

import { StoryScroller } from "@/components/StoryScroller";

/* Step 1 — Renew "Declined" cards: dealt one by one, stamp lands on each. */
function DeclineCards() {
  const cards = [
    { feed: "Price feed · Unverified node", px: "$0.2610", why: "stale · 12 min old" },
    { feed: "Price feed · Flash crash", px: "$0.0320", why: "liquidity wick · 3 sec old" },
    { feed: "Price feed · Manipulated", px: "$0.0900", why: "spoofed · 40 sec old" },
  ];
  return (
    <div className="v-declined">
      {cards.map((c, i) => (
        <div className="paycard" key={c.px} style={{ ["--i" as string]: i }}>
          <div className="pc-top">
            <span>{c.feed}</span>
            <span>#{i + 1}</span>
          </div>
          <div className="pc-bal">
            <small>Reported</small>
            <b>{c.px}</b>
          </div>
          <div className="pc-row">
            <span>XLM / USD · vs median $0.165</span>
          </div>
          <span className="pc-stamp">
            Deviated<small>{c.why}</small>
          </span>
        </div>
      ))}
    </div>
  );
}

/* Step 2 — the phone: notifications arrive one by one when the slide turns on. */
function PhoneNotifs() {
  const msgs = [
    {
      from: "Oracle · Chainlink",
      at: "09:02",
      tone: "bad",
      body: (
        <>
          Reading <b>DEVIATED</b>: $0.26 vs median $0.165. Spread 14,994 bps
          exceeds 500 bps tolerance.
        </>
      ),
    },
    {
      from: "Circuit Breaker",
      at: "09:03",
      tone: "bad",
      body: (
        <>
          Market <b>PAUSED</b>: resolution halted, funds locked pending oracle
          consensus.
        </>
      ),
    },
    {
      from: "Predictra",
      at: "09:06",
      tone: "good",
      body: (
        <>
          Consensus restored (121 bps). Median $0.165 ≥ strike $0.15 →{" "}
          <b>YES wins</b>. <a href="/proof">tx 0x4b62…a108 ↗</a>
        </>
      ),
    },
    {
      from: "Predictra · headsup",
      at: "21:40",
      tone: "warn",
      body: (
        <>
          Market #2 settles tomorrow (25 USDC pool). Two of three feeds agree so
          far — top up before the window closes.
        </>
      ),
    },
  ];
  return (
    <div className="phone story-phone">
      <div className="phone-notch" aria-hidden="true" />
      <div className="phone-day">Tuesday · market end</div>
      <div className="phone-msgs">
        {msgs.map((m, i) => (
          <div key={i} className={`sms ${m.tone}`} style={{ ["--i" as string]: i }}>
            <div className="sms-head">
              <span>{m.from}</span>
              <span>{m.at}</span>
            </div>
            <p>{m.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Step 3 — flow diagram: nodes fade in left to right. */
function Diagram() {
  return (
    <div className="v-flow">
      <div className="vf-row old">
        <span className="vf-node">Traders</span>
        <span className="vf-line" />
        <span className="vf-node">Market</span>
        <span className="vf-line" />
        <span className="vf-node x">
          One oracle
          <small>can decide alone</small>
        </span>
        <span className="vf-line" />
        <span className="vf-node">Payout</span>
      </div>
      <p className="vf-cap">
        Typical prediction market: one feed, one point of failure.
      </p>
      <div className="vf-row new">
        <span className="vf-node">Traders</span>
        <span className="vf-line" />
        <span className="vf-node dark">Predictra contract</span>
        <span className="vf-line" />
        <span className="vf-node">
          Median of 3
          <small>Reflector · RedStone · Chainlink</small>
        </span>
        <span className="vf-line" />
        <span className="vf-node">Payout</span>
      </div>
      <p className="vf-cap">
        Predictra: the feeds agree, or nobody gets paid. On Testnet you can
        simulate a deviating oracle from the market page and watch the breaker
        trip.
      </p>
    </div>
  );
}

/* Step 4 — receipt: lines print one by one, stamp lands last. */
function Receipt() {
  const rows: Array<[string, string]> = [
    ["Asset", "XLM / USD"],
    ["Strike", "$0.15"],
    ["Oracles", "3 feeds"],
    ["Max spread", "500 bps"],
    ["Median price", "$0.165"],
    ["Spread", "121 bps"],
    ["Outcome", "YES"],
  ];
  return (
    <div className="receipt story-receipt">
      <h3>RESOLUTION ORDER</h3>
      <div className="receipt-sub">Predictra · Testnet USDC · market #1</div>
      <div className="receipt-sep" />
      {rows.map(([l, v], i) => (
        <div key={l} className="receipt-row" style={{ ["--i" as string]: i }}>
          <span>{l}</span>
          <span>{v}</span>
        </div>
      ))}
      <div className="receipt-sep" />
      <div className="receipt-row" style={{ ["--i" as string]: rows.length }}>
        <span>Resolution proof</span>
        <a href="/proof" className="receipt-link">
          0x4b62…a108 ↗
        </a>
      </div>
      <div className="stamp-signed">Settled</div>
    </div>
  );
}

/* Step 5 — Renew Telegram mockup: messages fade up one by one. */
function BotMockup() {
  return (
    <div className="v-tg">
      <div className="tg-bar">
        <span className="tg-av">P</span>
        <span>
          <b>Predictra</b>
          <small>@predictra_guard</small>
        </span>
      </div>
      <div className="tg-msg">
        <b>Resolution paused</b>
        <p>
          Chainlink deviated to $0.26 (14,994 bps &gt; 500 bps). Market is in
          Disputed status while other feeds hold the median.
        </p>
        <span className="tg-btn">View breaker state</span>
      </div>
      <div className="tg-msg">
        <b>Consensus restored</b>
        <p>
          Median $0.165 ≥ strike $0.15 → YES. Winners can now claim the
          parimutuel pool.
        </p>
        <a className="tg-btn" href="/proof">
          On-chain proof ↗
        </a>
      </div>
      <div className="tg-msg me">/status</div>
      <div className="tg-msg">
        <p className="mono">
          #1 XLM above $0.15? 3/3 oracles live, 121 bps spread, Resolved.
        </p>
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
            <span>
              Market #1 · every event below happened on Stellar Testnet
            </span>
          </span>
        </div>
      </div>
      <StoryScroller steps={steps} />
    </section>
  );
}
