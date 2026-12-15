import { STELLAR_CONFIG } from "@predictra/shared";

export const env = {
  port: Number(process.env.PORT ?? 3001),
  sorobanRpcUrl:
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ?? STELLAR_CONFIG.sorobanRpcUrl,
  marketContractId: process.env.NEXT_PUBLIC_MARKET_CONTRACT_ID ?? "",
  oracleMode: (process.env.ORACLE_MODE ?? "mock") as "live" | "mock",
  enableDemoSimulation: process.env.ENABLE_DEMO_SIMULATION !== "false",
};
