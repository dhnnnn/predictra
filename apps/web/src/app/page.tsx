import Link from "next/link";
import { fetchMarkets } from "@/lib/api";
import { MarketsClient } from "@/components/MarketsClient";
import { Reveal } from "@/components/Reveal";
import { StorySection } from "@/components/StorySection";
import { CompareTable } from "@/components/CompareTable";
import { TimelineSection } from "@/components/TimelineSection";
import { PersonaTabs } from "@/components/PersonaTabs";
import { ChainRules } from "@/components/ChainRules";

export default async function HomePage() {
  const markets = await fetchMarkets();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2.25rem" }}>
      <Reveal>
        <section>
          <p className="eyebrow">Stellar Testnet · Protocol 30 &ldquo;Bell&rdquo;</p>
          <h1 className="h1">
            Hedge real-world risk.
            <br />
            Settled by the median.
          </h1>
          <p className="lead">
            Binary prediction markets for crypto, FX, and commodities on Stellar.
            Every resolution aggregates Reflector, RedStone, and Chainlink, and
            trips an automated circuit breaker if oracles disagree.
          </p>
          <div
            style={{
              display: "flex",
              gap: "0.75rem",
              marginTop: "1.35rem",
              flexWrap: "wrap",
            }}
          >
            <Link href="/markets/1" className="btn btn-primary">
              Open XLM Demo Market →
            </Link>
            <Link href="/proof" className="btn">
              Inspect On-Chain Proof
            </Link>
          </div>
        </section>
      </Reveal>

      <MarketsClient markets={markets} />

      <StorySection />

      <CompareTable />

      <div id="lifecycle">
        <TimelineSection />
      </div>

      <PersonaTabs />

      <div id="rules">
        <ChainRules />
      </div>
    </div>
  );
}
