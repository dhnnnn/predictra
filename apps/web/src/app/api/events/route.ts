import { NextRequest } from "next/server";
import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

export async function GET(req: NextRequest) {
  const guard = dynamicRoute(req);
  if (guard) return guard;
  return proxyToWorkers(req, "/events", { method: "GET" });
}
