import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = dynamicRoute(req);
  if (guard) return guard;
  const { id } = await params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId < 1) {
    return Response.json({ error: "Invalid event id" }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const url = (body as { evidenceUrl?: string })?.evidenceUrl;
  if (typeof url !== "string" || !/^https?:\/\/[^\s]+$/.test(url) || url.length > 500) {
    return Response.json({ error: "Invalid evidenceUrl" }, { status: 400 });
  }
  return proxyToWorkers(req, `/events/${eventId}/resolve-note`, {
    method: "POST",
    body: JSON.stringify({ evidenceUrl: url }),
  });
}
