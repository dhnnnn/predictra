import { Elysia } from "elysia";
import { computeImpliedProbability, type Market } from "@predictra/shared";

const SEED_MARKETS: Market[] = [
  {
    id: 1,
    title: "XLM above $0.15 on Dec 28, 2026?",
    category: "Crypto",
    assetSymbol: "XLM",
    strikePrice: 0.15,
    endTime: 1798416000,
    disputeDeadline: 1798459200,
    totalYes: 620,
    totalNo: 380,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
  {
    id: 2,
    title: "EUR/USD above 1.10 at end of month?",
    category: "FX",
    assetSymbol: "EURUSD",
    strikePrice: 1.1,
    endTime: 1798675200,
    disputeDeadline: 1798718400,
    totalYes: 410,
    totalNo: 590,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
  {
    id: 3,
    title: "BTC above $100,000 this week?",
    category: "Crypto",
    assetSymbol: "BTC",
    strikePrice: 100000,
    endTime: 1798416000,
    disputeDeadline: 1798459200,
    totalYes: 540,
    totalNo: 460,
    status: "Open",
    outcome: null,
    resolvedPrice: null,
  },
];

export const marketRoutes = new Elysia({ prefix: "/markets" })
  .get("/", () => {
    return SEED_MARKETS.map((m) => ({
      ...m,
      probability: computeImpliedProbability(m.totalYes, m.totalNo),
    }));
  })
  .get("/:id", ({ params, set }) => {
    const market = SEED_MARKETS.find((m) => m.id === Number(params.id));
    if (!market) {
      set.status = 404;
      return { error: "Market not found" };
    }
    return {
      ...market,
      probability: computeImpliedProbability(market.totalYes, market.totalNo),
    };
  });
