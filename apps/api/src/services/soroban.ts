import type { PredictraClient } from "@predictra/sdk";
import { env } from "../config/env";

/**
 * Lazy, cached Soroban client.
 *
 * `@stellar/stellar-sdk` pulls in axios, which performs disallowed
 * global-scope work (Math.random) at module init on Cloudflare Workers.
 * Importing it dynamically — on the first request instead of at bundle
 * startup — keeps the Worker deployable while caching the client for
 * subsequent requests.
 */
let cached: PredictraClient | null = null;

export async function getSorobanClient(): Promise<PredictraClient> {
  if (!cached) {
    const { PredictraClient } = await import("@predictra/sdk");
    cached = new PredictraClient({
      rpcUrl: env.sorobanRpcUrl,
      marketContractId: env.marketContractId,
    });
  }
  return cached;
}
