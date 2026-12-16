import { Reveal } from "@/components/Reveal";

/** Right under the hero: what Predictra is, in three steps, each with a small picture of the real screen. */
export function HowItWorks() {
  return (
    <section className="band how" id="how">
      <div className="shell">
        <Reveal>
          <div className="section-head">
            <h2 className="h1">How Predictra works. No trusted feed at any step.</h2>
            <p>
              Think of a hedge that settles itself. The market fixes its strike
              and feeds once, traders take sides in USDC, and the contract
              settles on the median of three oracles after that.
            </p>
          </div>
        </Reveal>
        <ol className="how-grid">
          <li>
            <span className="how-n">1 · The market</span>
            <h3>Fixes its rules before anyone trades</h3>
            <p>
              Strike, oracle set, tolerance. One transaction. Every trader sees
              exactly how this market can settle before USDC moves.
            </p>
            <div className="how-pic">
              <div className="hp-row">
                <b>XLM above $0.15 by Friday?</b>
                <span className="mono">3 feeds · 500 bps</span>
              </div>
              <div className="hp-link">
                <span className="mono">predicttra-market.vercel.app/markets/17wdrqp</span>
                <span className="hp-btn">Open</span>
              </div>
            </div>
          </li>
          <li>
            <span className="how-n">2 · The trader</span>
            <h3>Takes a side from their own wallet</h3>
            <p>
              One USDC transfer, no gas guessing. The parimutuel pool sets your
              odds: the more NO, the cheaper YES — and the contract holds the
              money, not a bookmaker.
            </p>
            <div className="how-pic">
              <div className="hp-row">
                <span>You agree to</span>
                <b className="mono">median of 3 · 500 bps max</b>
              </div>
              <div className="hp-row muted">
                <span>Trusted price API needed</span>
                <b>none</b>
              </div>
              <span className="hp-cta">Buy YES · 25 USDC</span>
            </div>
          </li>
          <li>
            <span className="how-n">3 · Predictra</span>
            <h3>Settles on the median, by itself</h3>
            <p>
              Reads all three feeds, trips the breaker if they disagree past
              500 bps, settles on the median, and refunds everyone if consensus
              never returns. Payout is enforced by Soroban.
            </p>
            <div className="how-pic">
              <div className="hp-note good">
                <b>Median holds: YES wins</b>
                <span className="mono">121 bps</span>
              </div>
              <div className="hp-note warn">
                <b>One feed deviated: paused</b>
                <span>breaker</span>
              </div>
              <div className="hp-note rec">
                <b>Refunded if no consensus</b>
                <span className="mono">100%</span>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
