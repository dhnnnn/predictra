import { rpc as SorobanRpc } from "@stellar/stellar-sdk";
import { STELLAR_CONFIG } from "@predictra/shared";

export interface PredictraClientConfig {
  rpcUrl?: string;
  networkPassphrase?: string;
  marketContractId: string;
}

export class PredictraClient {
  readonly server: SorobanRpc.Server;
  readonly networkPassphrase: string;
  readonly marketContractId: string;

  constructor(config: PredictraClientConfig) {
    this.server = new SorobanRpc.Server(
      config.rpcUrl ?? STELLAR_CONFIG.sorobanRpcUrl
    );
    this.networkPassphrase =
      config.networkPassphrase ?? STELLAR_CONFIG.networkPassphrase;
    this.marketContractId = config.marketContractId;
  }

  async getHealth(): Promise<{ status: string; latestLedger: number }> {
    const [health, ledger] = await Promise.all([
      this.server.getHealth(),
      this.server.getLatestLedger(),
    ]);
    return {
      status: health.status,
      latestLedger: ledger.sequence,
    };
  }
}
