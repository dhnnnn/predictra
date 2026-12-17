import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

const STELLAR_ADDRESS_RE = /^G[A-Z2-7]{55}$/;
const ASSET_RE = /^[A-Z0-9]{1,12}$/;
const MAX_END_TIME = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 365; // ≤1yr ahead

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
    assetSymbol?: string;
    strikePrice?: number;
    endTime?: number;
  };
  if (
    !b ||
    typeof b.sourceAddress !== "string" ||
    !STELLAR_ADDRESS_RE.test(b.sourceAddress) ||
    typeof b.assetSymbol !== "string" ||
    !ASSET_RE.test(b.assetSymbol) ||
    typeof b.strikePrice !== "number" ||
    !Number.isFinite(b.strikePrice) ||
    b.strikePrice <= 0 ||
    b.strikePrice > 1_000_000_000 ||
    typeof b.endTime !== "number" ||
    !Number.isInteger(b.endTime) ||
    b.endTime <= Math.floor(Date.now() / 1000) + 60 ||
    b.endTime > MAX_END_TIME
  ) {
    return Response.json({ error: "Invalid body" }, { status: 400 });
  }
  return proxyToWorkers(req, "/tx/build-create", {
    method: "POST",
    body: JSON.stringify({
      sourceAddress: b.sourceAddress,
      assetSymbol: b.assetSymbol,
      strikePrice: b.strikePrice,
      endTime: b.endTime,
    }),
  });
}
