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
  // Only allow numeric market ids to avoid path injection into upstream.
  if (!/^\d+$/.test(id)) {
    return Response.json({ error: "Invalid market id" }, { status: 400 });
  }
  return proxyToWorkers(req, `/markets/${id}`);
}
