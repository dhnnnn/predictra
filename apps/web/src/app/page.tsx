import { fetchMarketsServer, fetchEventsServer } from "@/lib/api-server";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { StorySection } from "@/components/StorySection";
import { CompareTable } from "@/components/CompareTable";
import { TimelineSection, TimelineHead } from "@/components/TimelineSection";
import { ChainRules } from "@/components/ChainRules";
import { computeProtocolStats } from "@/lib/protocol-stats";

// Live protocol stats: never freeze them into the build output.
export const revalidate = 0;

export default async function HomePage() {
  const [markets, events] = await Promise.all([
    fetchMarketsServer(),
    fetchEventsServer(),
  ]);
  const stats = computeProtocolStats(markets, events);

  return (
    <>
      <div className="shell">
        <Hero stats={stats} />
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
