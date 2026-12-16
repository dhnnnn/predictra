import { Elysia } from "elysia";
import { getSorobanClient } from "../services/soroban";
import { env } from "../config/env";
import type { Market, Position } from "@predictra/shared";

export const portfolioRoutes = new Elysia({ prefix: "/portfolio" }).get(
  "/:address",
  async ({ params, set }) => {
    if (!env.marketContractId) {
      set.status = 503;
      return { error: "MARKET_CONTRACT_ID is not configured", positions: [] };
    }

    const sorobanClient = await getSorobanClient();
    const count = await sorobanClient.getMarketCount().catch(() => 0);
    const positions: Array<Position & { market: Market | null }> = [];

    for (let id = 1; id <= count; id++) {
      const position = await sorobanClient
        .getPosition(id, params.address)
        .catch(() => null);
      if (!position || (position.yesAmount === 0 && position.noAmount === 0)) {
        continue;
      }
      const market = await sorobanClient.getMarket(id).catch(() => null);
      positions.push({
        ...position,
        market: market
          ? {
              ...market,
              title:
                market.assetSymbol === "XLM"
                  ? "XLM above strike by market end?"
                  : `${market.assetSymbol} above strike?`,
              category:
                market.assetSymbol.toUpperCase() === "EURUSD"
                  ? "FX"
                  : market.assetSymbol.toUpperCase() === "BTC"
                    ? "Crypto"
                    : market.assetSymbol.toUpperCase() === "XLM"
                      ? "Crypto"
                      : "Commodity",
            }
          : null,
      });
    }

    return { address: params.address, positions };
  }
);
