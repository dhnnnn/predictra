import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

const ALLOWED_ASSETS = new Set(["XLM", "BTC", "EURUSD"]);

export async function POST(req: NextRequest) {
  const guard = dynamicRoute(req);
  if (guard) return guard;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const b = body as { assetSymbol?: string; multiplier?: number | null };
  if (
    !b ||
    typeof b.assetSymbol !== "string" ||
    !ALLOWED_ASSETS.has(b.assetSymbol.toUpperCase()) ||
    (b.multiplier !== null && typeof b.multiplier !== "number")
  ) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  return proxyToWorkers(req, "/oracles/simulate-deviation", {
    method: "POST",
    body: JSON.stringify({
      assetSymbol: b.assetSymbol.toUpperCase(),
      multiplier: b.multiplier,
    }),
  });
}
