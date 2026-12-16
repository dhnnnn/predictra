import { STELLAR_CONFIG } from "@predictra/shared";

/** Deployed Testnet market contract (see docs/DEPLOYMENT.md). */
const DEPLOYED_MARKET_CONTRACT_ID =
  "CDYCTHSGWMBPWF7MVE2AMZ2OJGB2XCSFEQBDLXY2OZEXGXSBHNNVULWR";

export const env = {
  port: Number(process.env.PORT ?? 3001),
  sorobanRpcUrl:
    process.env.SOROBAN_RPC_URL ??
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ??
    STELLAR_CONFIG.sorobanRpcUrl,
  marketContractId:
    process.env.MARKET_CONTRACT_ID ?? DEPLOYED_MARKET_CONTRACT_ID,
  oracleMode: (process.env.ORACLE_MODE ?? "mock") as "live" | "mock",
  enableDemoSimulation: process.env.ENABLE_DEMO_SIMULATION !== "false",
};
