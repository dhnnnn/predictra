import { Elysia } from "elysia";
import { PredictraClient } from "@predictra/sdk";
import { env } from "../config/env";

const client = new PredictraClient({
  rpcUrl: env.sorobanRpcUrl,
  marketContractId: env.marketContractId,
});

export const healthRoutes = new Elysia({ prefix: "/health" }).get(
  "/",
  async () => {
    let stellarStatus = "unknown";
    let latestLedger = 0;

    try {
      const health = await client.getHealth();
      stellarStatus = health.status;
      latestLedger = health.latestLedger;
    } catch {
      stellarStatus = "unreachable";
    }

    return {
      ok: true,
      service: "predictra-api",
      oracleMode: env.oracleMode,
      stellar: {
        status: stellarStatus,
        latestLedger,
      },
    };
  }
);
