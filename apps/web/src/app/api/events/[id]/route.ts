import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

export async function GET(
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
  return proxyToWorkers(req, `/events/${eventId}`, { method: "GET" });
}
