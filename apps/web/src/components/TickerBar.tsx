import { fetchMarketsServer, fetchOracleConsensusServer } from "@/lib/api-server";
import { MarketTicker } from "@/components/MarketTicker";
import { HIDDEN_MARKET_IDS } from "@/lib/protocol-stats";

const TICKER_ASSETS = ["XLM", "BTC", "ETH", "SOL", "EURUSD", "XAUUSD"];

/**
 * Server wrapper that provides initial ticker data, rendered above the
 * navbar on every page. Only open, unexpired, non-smoke markets are shown —
 * same catalogue rules as the markets page, so the ticker can't imply more
 * (or fewer) live hedging markets than the headline stats claim.
 */
export async function TickerBar() {
  const now = Date.now();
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
      initialMarkets={markets
        .filter(
          (m) =>
            !HIDDEN_MARKET_IDS.has(m.id) &&
            m.status === "Open" &&
            m.endTime * 1000 > now
        )
        .map((m) => ({
          id: m.id,
          title: m.title,
          pool: m.probability.totalPool,
          yes: m.totalYes,
          status: m.status,
          endTime: m.endTime,
        }))}
    />
  );
}
