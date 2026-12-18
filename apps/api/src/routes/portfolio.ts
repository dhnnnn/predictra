import { Elysia } from "elysia";
import { getSorobanClient } from "../services/soroban";
import { env } from "../config/env";
import type { Market, Position } from "@predictra/shared";

function priceMarketTitle(assetSymbol: string): string {
  return `${assetSymbol} above strike by market end?`;
}

function priceMarketCategory(assetSymbol: string): string {
  switch (assetSymbol.toUpperCase()) {
    case "EURUSD":
      return "FX";
    case "BTC":
    case "XLM":
      return "Crypto";
    default:
      return "Commodity";
  }
}

export const portfolioRoutes = new Elysia({ prefix: "/portfolio" }).get(
  "/:address",
  async ({ params, set }) => {
    if (!/^G[A-Z2-7]{55}$/.test(params.address)) {
      set.status = 400;
      return { error: "Invalid address", positions: [], eventPositions: [] };
    }
    if (!env.marketContractId) {
      set.status = 503;
      return { error: "MARKET_CONTRACT_ID is not configured", positions: [], eventPositions: [] };
    }

    const sorobanClient = await getSorobanClient();

    // Price (hedging) markets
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
              title: priceMarketTitle(market.assetSymbol),
              category: priceMarketCategory(market.assetSymbol) as Market["category"],
            }
          : null,
      });
    }

    // Event markets (Polymarket-style)
    const eventCount = await sorobanClient.getEventCount().catch(() => 0);
    const eventPositions: Array<{
      eventId: number;
      yesAmount: number;
      noAmount: number;
      claimed: boolean;
      event: {
        question: string;
        status: string;
        outcome: boolean | null;
        endTime: number;
        creator: string;
      } | null;
    }> = [];
    for (let id = 1; id <= eventCount; id++) {
      const position = await sorobanClient
        .getEventPosition(id, params.address)
        .catch(() => null);
      if (!position || (position.yesAmount === 0 && position.noAmount === 0)) {
        continue;
      }
      const event = await sorobanClient.getEvent(id).catch(() => null);
      eventPositions.push({
        eventId: id,
        yesAmount: position.yesAmount,
        noAmount: position.noAmount,
        claimed: position.claimed,
        event: event
          ? {
              question: event.question,
              status: String(event.status),
              outcome: event.outcome ?? null,
              endTime: Number(event.endTime),
              creator: String(event.creator),
            }
          : null,
      });
    }

    return { address: params.address, positions, eventPositions };
  }
);
