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
  const b = body as { sourceAddress?: string };
  if (
    !b ||
    typeof b.sourceAddress !== "string" ||
    !STELLAR_ADDRESS_RE.test(b.sourceAddress)
  ) {
    return Response.json({ error: "Invalid address" }, { status: 400 });
  }
  return proxyToWorkers(req, "/trustline/build-usdc", {
    method: "POST",
    body: JSON.stringify({ sourceAddress: b.sourceAddress }),
  });
}
