import { notFound } from "next/navigation";
import { fetchEventServer } from "@/lib/api-server";
import { EventDetailClient } from "@/components/EventDetailClient";
import { slugToEventId } from "@/lib/slug";

export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const id = slugToEventId(slug);
  const event = id === null ? null : await fetchEventServer(id);
  return {
    title: event ? `${event.question} — Predictra` : "Event Market — Predictra",
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const id = slugToEventId(slug);
  const event = id === null ? null : await fetchEventServer(id);
  if (!event) {
    notFound();
  }

  return <EventDetailClient initialEvent={event} />;
}
