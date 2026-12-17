import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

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
    marketId?: number;
    isYes?: boolean;
    amount?: number;
  };
  const STELLAR_ADDRESS_RE = /^G[A-Z2-7]{55}$/;
  if (
    !b ||
    typeof b.sourceAddress !== "string" ||
    !STELLAR_ADDRESS_RE.test(b.sourceAddress) ||
    !Number.isInteger(b.marketId) ||
    (b.marketId ?? 0) < 1 ||
    typeof b.isYes !== "boolean" ||
    typeof b.amount !== "number" ||
    !Number.isFinite(b.amount) ||
    b.amount <= 0 ||
    b.amount > 1_000_000
  ) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  return proxyToWorkers(req, "/tx/build-buy", {
    method: "POST",
    body: JSON.stringify({
      sourceAddress: b.sourceAddress,
      marketId: b.marketId,
      isYes: b.isYes,
      amount: b.amount,
    }),
  });
}
