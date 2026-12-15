export function computeMedian(prices: number[]): number {
  if (prices.length === 0) {
    throw new Error("Cannot compute median of empty price list");
  }
  const sorted = [...prices].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

export function computeSpreadBps(prices: number[]): number {
  if (prices.length === 0) return 0;
  const median = computeMedian(prices);
  if (median <= 0) return 0;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return Math.round(((max - min) * 10_000) / median);
}

export function computeImpliedProbability(totalYes: number, totalNo: number): {
  yesPct: number;
  noPct: number;
} {
  const total = totalYes + totalNo;
  if (total <= 0) {
    return { yesPct: 50, noPct: 50 };
  }
  const yesPct = Math.round((totalYes / total) * 100);
  return { yesPct, noPct: 100 - yesPct };
}
