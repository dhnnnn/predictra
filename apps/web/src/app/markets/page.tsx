import { fetchMarketsServer, fetchEventsServer } from "@/lib/api-server";
import { MarketsClient } from "@/components/MarketsClient";
import { computeProtocolStats } from "@/lib/protocol-stats";

export const revalidate = 0;

export const metadata = {
  title: "Markets — Predictra",
  description: "All live on-chain hedging markets.",
};

export default async function MarketsPage() {
  const [markets, events] = await Promise.all([
    fetchMarketsServer(),
    fetchEventsServer(),
  ]);
  const stats = computeProtocolStats(markets, events);
  return (
    <div className="shell" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <MarketsClient markets={markets} stats={stats} />
    </div>
  );
}
