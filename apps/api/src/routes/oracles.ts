import { Elysia, t } from "elysia";
import { env } from "../config/env";
import {
  getOracleConsensus,
  setSimulatedDeviation,
} from "../services/oracle-aggregator";

export const oracleRoutes = new Elysia({ prefix: "/oracles" })
  .get("/:asset", ({ params }) => {
    return getOracleConsensus(params.asset);
  })
  .post(
    "/simulate-deviation",
    ({ body, set }) => {
      if (!env.enableDemoSimulation) {
        set.status = 403;
        return { error: "Demo simulation is disabled" };
      }
      setSimulatedDeviation(body.assetSymbol, body.multiplier);
      return getOracleConsensus(body.assetSymbol);
    },
    {
      body: t.Object({
        assetSymbol: t.String(),
        multiplier: t.Nullable(t.Number()),
      }),
    }
  );
