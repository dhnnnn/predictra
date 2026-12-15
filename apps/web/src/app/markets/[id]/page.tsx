import { notFound } from "next/navigation";
import { fetchMarket, fetchOracleConsensus } from "@/lib/api";
import { MarketDetailClient } from "@/components/MarketDetailClient";

export default async function MarketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const market = await fetchMarket(Number(id));
  if (!market) {
    notFound();
  }

  const oracle = await fetchOracleConsensus(market.assetSymbol);

  return <MarketDetailClient initialMarket={market} initialOracle={oracle} />;
}
