import { fetchMarketsServer, fetchEventsServer, fetchOracleConsensusServer } from "@/lib/api-server";
import { Hero } from "@/components/Hero";
import { MarketTicker } from "@/components/MarketTicker";
import { HowItWorks } from "@/components/HowItWorks";
import { StorySection } from "@/components/StorySection";
import { CompareTable } from "@/components/CompareTable";
import { TimelineSection, TimelineHead } from "@/components/TimelineSection";
import { ChainRules } from "@/components/ChainRules";
import { computeProtocolStats } from "@/lib/protocol-stats";

// Live protocol stats: never freeze them into the build output.
export const revalidate = 0;

export default async function HomePage() {
  const [markets, events] = await Promise.all([
    fetchMarketsServer(),
    fetchEventsServer(),
  ]);
  const stats = computeProtocolStats(markets, events);

  const TICKER_ASSETS = ["XLM", "BTC", "ETH", "SOL", "EURUSD", "XAUUSD"];
  const tickerAssets = await Promise.all(
    TICKER_ASSETS.map(async (symbol) => {
      try {
        const o = await fetchOracleConsensusServer(symbol);
        return o
          ? {
              symbol,
              price: o.medianPrice,
              spreadBps: o.spreadBps,
              breakerTripped: o.breakerTripped,
            }
          : null;
      } catch {
        return null;
      }
    })
  );

  return (
    <>
      <div className="shell">
        <Hero stats={stats} />
        <MarketTicker
          initialAssets={tickerAssets.filter(
            (a): a is NonNullable<typeof a> => a !== null
          )}
          initialMarkets={markets.map((m) => ({
            title: m.title,
            pool: m.probability.totalPool,
            yes: m.totalYes,
            status: m.status,
          }))}
        />
      </div>
      <HowItWorks />
      <StorySection />
      <CompareTable />
      <div id="lifecycle">
        <TimelineHead />
        <TimelineSection />
      </div>
      <div id="rules">
        <ChainRules />
      </div>
    </>
  );
}
