import {
  computeMedian,
  computeSpreadBps,
  STELLAR_CONFIG,
  type OracleConsensus,
  type OracleReading,
} from "@predictra/shared";

const BASE_PRICES: Record<string, number> = {
  XLM: 0.165,
  BTC: 98500,
  ETH: 3400,
  SOL: 160,
  EURUSD: 1.16,
  XAUUSD: 4200,
};

const simulatedDeviations = new Map<string, number>();

export function setSimulatedDeviation(assetSymbol: string, multiplier: number | null) {
  const key = assetSymbol.toUpperCase();
  if (multiplier === null) {
    simulatedDeviations.delete(key);
  } else {
    simulatedDeviations.set(key, multiplier);
  }
}

export function getOracleConsensus(assetSymbol: string): OracleConsensus {
  const key = assetSymbol.toUpperCase();
  const base = BASE_PRICES[key] ?? 1.0;
  const now = Math.floor(Date.now() / 1000);
  const deviation = simulatedDeviations.get(key);

  const readings: OracleReading[] = [
    { source: "reflector", assetSymbol: key, price: Number((base * 1.001).toFixed(4)), timestamp: now },
    { source: "redstone", assetSymbol: key, price: Number((base * 0.999).toFixed(4)), timestamp: now },
    {
      source: "chainlink",
      assetSymbol: key,
      price: Number((base * (deviation ?? 1.0)).toFixed(4)),
      timestamp: now,
    },
  ];

  const prices = readings.map((r) => r.price);
  const medianPrice = computeMedian(prices);
  const spreadBps = computeSpreadBps(prices);
  const breakerTripped = spreadBps > STELLAR_CONFIG.defaultMaxDeviationBps;

  return {
    assetSymbol: key,
    readings,
    medianPrice,
    spreadBps,
    breakerTripped,
  };
}
