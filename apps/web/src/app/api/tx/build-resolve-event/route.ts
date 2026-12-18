import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

const STELLAR_ADDRESS_RE = /^G[A-Z2-7]{55}$/;

export async function POST(req: NextRequest) {
  const guard = dynamicRoute(req);
  if (guard) return guard;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const b = body as {
    sourceAddress?: string;
    eventId?: number;
    outcome?: boolean;
  };
  if (
    !b ||
    typeof b.sourceAddress !== "string" ||
    !STELLAR_ADDRESS_RE.test(b.sourceAddress) ||
    !Number.isInteger(b.eventId) ||
    (b.eventId ?? 0) < 1 ||
    typeof b.outcome !== "boolean"
  ) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  return proxyToWorkers(req, "/tx/build-resolve-event", {
    method: "POST",
    body: JSON.stringify({
      sourceAddress: b.sourceAddress,
      eventId: b.eventId,
      outcome: b.outcome,
    }),
  });
}
