import { fetchMarketsServer } from "@/lib/api-server";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { StorySection } from "@/components/StorySection";
import { CompareTable } from "@/components/CompareTable";
import { TimelineSection, TimelineHead } from "@/components/TimelineSection";
import { ChainRules } from "@/components/ChainRules";

export default async function HomePage() {
  const markets = await fetchMarketsServer();

  return (
    <>
      <div className="shell">
        <Hero marketCount={markets.length} />
      </div>
      <HowItWorks />
      <StorySection />
      <CompareTable />
      <div id="lifecycle">
        <TimelineHead />
        <TimelineSection />
      </div>
      <div id="rules">
        <ChainRules />
      </div>
    </>
  );
}
