import { PredictionsClient } from "@/components/PredictionsClient";

export const metadata = {
  title: "My Predictions — Predictra",
  description: "Your on-chain positions across all Predictra markets.",
};

export default function PortfolioPage() {
  return (
    <div className="shell" style={{ paddingTop: "2.5rem", paddingBottom: "4rem" }}>
      <PredictionsClient />
    </div>
  );
}
