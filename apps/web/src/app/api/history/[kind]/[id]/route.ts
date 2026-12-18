import { NextRequest } from "next/server";
import { proxyToWorkers } from "@/lib/server-proxy";

export const revalidate = 0;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ kind: string; id: string }> }
) {
  const { kind, id } = await params;
  if (kind !== "market" && kind !== "event") {
    return Response.json({ error: "Invalid kind", points: [] }, { status: 400 });
  }
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId < 1) {
    return Response.json({ error: "Invalid id", points: [] }, { status: 400 });
  }
  return proxyToWorkers(req, `/history/${kind}/${numericId}`, { method: "GET" });
}