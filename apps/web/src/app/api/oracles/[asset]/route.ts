import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

const ALLOWED_ASSETS = new Set(["XLM", "BTC", "ETH", "SOL", "EURUSD", "XAUUSD"]);

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ asset: string }> }
) {
  const guard = dynamicRoute(req);
  if (guard) return guard;
  const { asset } = await params;
  const symbol = asset.toUpperCase();
  if (!ALLOWED_ASSETS.has(symbol)) {
    return Response.json({ error: "Unknown asset" }, { status: 400 });
  }
  return proxyToWorkers(req, `/oracles/${symbol}`);
}
