import { proxyToWorkers, dynamicRoute } from "@/lib/server-proxy";

export const revalidate = 0;

export async function GET(req: Request) {
  const guard = dynamicRoute(req as never);
  if (guard) return guard;
  return proxyToWorkers(req as never, "/markets");
}
