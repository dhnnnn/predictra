import { notFound } from "next/navigation";
import { fetchMarketServer, fetchOracleConsensusServer } from "@/lib/api-server";
import { MarketDetailClient } from "@/components/MarketDetailClient";
import { slugToMarketId } from "@/lib/slug";

export default async function MarketDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const id = slugToMarketId(slug);
  const market = id === null ? null : await fetchMarketServer(id);
  if (!market) {
    notFound();
  }

  const oracle = await fetchOracleConsensusServer(market.assetSymbol);

  return <MarketDetailClient initialMarket={market} initialOracle={oracle} />;
}
