import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { env } from "./config/env";
import { healthRoutes } from "./routes/health";
import { marketRoutes } from "./routes/markets";
import { oracleRoutes } from "./routes/oracles";
import { portfolioRoutes } from "./routes/portfolio";
import { txRoutes } from "./routes/tx";

export const app = new Elysia()
  .use(cors())
  .use(healthRoutes)
  .use(marketRoutes)
  .use(oracleRoutes)
  .use(portfolioRoutes)
  .use(txRoutes);

if (import.meta.main) {
  app.listen(env.port);
  console.log(`Predictra API running at http://localhost:${env.port}`);
}

export type App = typeof app;
