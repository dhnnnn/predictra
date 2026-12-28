import { fetchMarketsServer, fetchOracleConsensusServer } from "@/lib/api-server";
import { MarketTicker } from "@/components/MarketTicker";

const TICKER_ASSETS = ["XLM", "BTC", "ETH", "SOL", "EURUSD", "XAUUSD"];

/**
 * Server wrapper that provides initial ticker data, rendered above the
 * navbar on every page.
 */
export async function TickerBar() {
  const [markets, assets] = await Promise.all([
    fetchMarketsServer(),
    Promise.all(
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
    ),
  ]);

  return (
    <MarketTicker
      initialAssets={assets.filter(
        (a): a is NonNullable<typeof a> => a !== null
      )}
      initialMarkets={markets.map((m) => ({
        title: m.title,
        pool: m.probability.totalPool,
        yes: m.totalYes,
        status: m.status,
      }))}
    />
  );
}
