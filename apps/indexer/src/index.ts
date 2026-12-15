import { STELLAR_CONFIG } from "@predictra/shared";

export async function pollOnce() {
  console.log(`[indexer] Polling Soroban RPC: ${STELLAR_CONFIG.sorobanRpcUrl}`);
}

if (import.meta.main) {
  await pollOnce();
}
