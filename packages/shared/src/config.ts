export const STELLAR_CONFIG = {
  networkPassphrase: "Test SDF Network ; September 2015",
  sorobanRpcUrl: "https://soroban-testnet.stellar.org",
  horizonUrl: "https://horizon-testnet.stellar.org",
  explorerTxUrl: "https://stellar.expert/explorer/testnet/tx",
  priceScale: 10_000_000, // 1e7
  defaultMaxDeviationBps: 500, // 5%
} as const;
