import { notFound } from "next/navigation";
import { fetchMarket, fetchOracleConsensus } from "@/lib/api";
import { MarketDetailClient } from "@/components/MarketDetailClient";
import { slugToMarketId } from "@/lib/slug";

export default async function MarketDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const id = slugToMarketId(slug);
  const market = id === null ? null : await fetchMarket(id);
  if (!market) {
    notFound();
  }

  const oracle = await fetchOracleConsensus(market.assetSymbol);

  return <MarketDetailClient initialMarket={market} initialOracle={oracle} />;
}
