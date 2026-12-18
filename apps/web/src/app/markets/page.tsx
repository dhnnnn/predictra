import { fetchMarketsServer } from "@/lib/api-server";
import { MarketsClient } from "@/components/MarketsClient";

export const revalidate = 0;

export const metadata = {
  title: "Markets — Predictra",
  description: "All live on-chain hedging markets.",
};

export default async function MarketsPage() {
  const markets = await fetchMarketsServer();
  return (
    <div className="shell" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <MarketsClient markets={markets} />
    </div>
  );
}
