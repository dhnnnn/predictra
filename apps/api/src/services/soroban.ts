import { PredictraClient } from "@predictra/sdk";
import { env } from "../config/env";

export const sorobanClient = new PredictraClient({
  rpcUrl: env.sorobanRpcUrl,
  marketContractId: env.marketContractId,
});
