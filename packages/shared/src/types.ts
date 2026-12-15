export type MarketStatus = "Open" | "Disputed" | "Resolved" | "Refunded";

export type MarketCategory = "Crypto" | "FX" | "Commodity";

export interface Market {
  id: number;
  title: string;
  category: MarketCategory;
  assetSymbol: string;
  strikePrice: number;
  endTime: number;
  disputeDeadline: number;
  totalYes: number;
  totalNo: number;
  status: MarketStatus;
  outcome: boolean | null;
  resolvedPrice: number | null;
}

export type OracleSource = "reflector" | "redstone" | "chainlink";

export interface OracleReading {
  source: OracleSource;
  assetSymbol: string;
  price: number;
  timestamp: number;
}

export interface OracleConsensus {
  assetSymbol: string;
  readings: OracleReading[];
  medianPrice: number;
  spreadBps: number;
  breakerTripped: boolean;
}

export interface Position {
  marketId: number;
  address: string;
  yesAmount: number;
  noAmount: number;
  claimed: boolean;
}
