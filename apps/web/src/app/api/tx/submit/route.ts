import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

/** Signed XDR from a wallet — forwarded as-is to the Workers submitter. */
export async function POST(req: NextRequest) {
  const guard = dynamicRoute(req);
  if (guard) return guard;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const b = body as { signedXdr?: string };
  if (
    !b ||
    typeof b.signedXdr !== "string" ||
    b.signedXdr.length === 0 ||
    b.signedXdr.length > 200_000
  ) {
    return Response.json({ error: "Invalid signed XDR" }, { status: 400 });
  }
  return proxyToWorkers(req, "/tx/submit", {
    method: "POST",
    body: JSON.stringify({ signedXdr: b.signedXdr }),
  });
}
