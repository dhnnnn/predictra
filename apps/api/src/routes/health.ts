import { Elysia } from "elysia";
import { getSorobanClient } from "../services/soroban";
import { env } from "../config/env";

export const healthRoutes = new Elysia({ prefix: "/health" }).get(
  "/",
  async () => {
    let stellarStatus = "unknown";
    let latestLedger = 0;

    try {
      const client = await getSorobanClient();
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
