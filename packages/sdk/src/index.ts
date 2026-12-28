import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  TransactionBuilder,
  nativeToScVal,
  rpc as SorobanRpc,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import {
  STELLAR_CONFIG,
  type MarketStatus,
  type Position,
} from "@predictra/shared";

const READONLY_SOURCE =
  "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

export interface PredictraClientConfig {
  rpcUrl?: string;
  networkPassphrase?: string;
  marketContractId: string;
}

export interface OnChainMarket {
  id: number;
  assetSymbol: string;
  strikePrice: number;
  endTime: number;
  disputeDeadline: number;
  totalYes: number;
  totalNo: number;
  status: MarketStatus;
  outcome: boolean | null;
  resolvedPrice: number | null;
}

export interface OnChainEventMarket {
  id: number;
  question: string;
  creator: string;
  endTime: number;
  totalYes: number;
  totalNo: number;
  status: MarketStatus;
  outcome: boolean | null;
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

  private get contract(): Contract {
    if (!this.marketContractId) {
      throw new Error("marketContractId is not configured");
    }
    return new Contract(this.marketContractId);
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

  private async simulateRead<T>(
    method: string,
    args: xdr.ScVal[]
  ): Promise<T | null> {
    const account = new Account(READONLY_SOURCE, "0");
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call(method, ...args))
      .setTimeout(30)
      .build();

    const sim = await this.server.simulateTransaction(tx);
    if (!SorobanRpc.Api.isSimulationSuccess(sim) || !sim.result?.retval) {
      return null;
    }
    return scValToNative(sim.result.retval) as T;
  }

  private async prepareWriteTx(
    sourceAddress: string,
    method: string,
    args: xdr.ScVal[]
  ): Promise<string> {
    const account = await this.server.getAccount(sourceAddress);
    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    })
      .addOperation(this.contract.call(method, ...args))
      .setTimeout(60)
      .build();

    const prepared = await this.server.prepareTransaction(tx);
    return prepared.toXDR();
  }

  async getMarketCount(): Promise<number> {
    const raw = await this.simulateRead<bigint | number>(
      "get_market_count",
      []
    );
    return raw !== null ? Number(raw) : 0;
  }

  async getEventCount(): Promise<number> {
    const raw = await this.simulateRead<bigint | number>("get_event_count", []);
    return raw !== null ? Number(raw) : 0;
  }

  async getEvent(
    eventId: number
  ): Promise<OnChainEventMarket | null> {
    const raw = await this.simulateRead<Record<string, unknown> | null>(
      "get_event_view",
      [nativeToScVal(eventId, { type: "u64" })]
    );
    if (!raw) return null;

    const statusRaw = Array.isArray(raw.status)
      ? String(raw.status[0])
      : String(raw.status);

    return {
      id: Number(raw.id),
      question: String(raw.question),
      creator: String(raw.creator),
      endTime: Number(raw.end_time),
      totalYes: Number(raw.total_yes) / STELLAR_CONFIG.priceScale,
      totalNo: Number(raw.total_no) / STELLAR_CONFIG.priceScale,
      status: statusRaw as MarketStatus,
      outcome:
        raw.outcome === null || raw.outcome === undefined
          ? null
          : Boolean(raw.outcome),
    };
  }

  async buildCreateEventMarketTx(params: {
    sourceAddress: string;
    question: string;
    endTime: number;
  }): Promise<string> {
    return this.prepareWriteTx(params.sourceAddress, "create_event_market", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.question, { type: "string" }),
      nativeToScVal(params.endTime, { type: "u64" }),
    ]);
  }

  async buildBuyEventPositionTx(params: {
    sourceAddress: string;
    eventId: number;
    isYes: boolean;
    amount: number;
  }): Promise<string> {
    const scaledAmount = BigInt(
      Math.round(params.amount * STELLAR_CONFIG.priceScale)
    );
    return this.prepareWriteTx(params.sourceAddress, "buy_event_position", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.eventId, { type: "u64" }),
      nativeToScVal(params.isYes, { type: "bool" }),
      nativeToScVal(scaledAmount, { type: "i128" }),
    ]);
  }

  async buildResolveEventTx(params: {
    sourceAddress: string;
    eventId: number;
    outcome: boolean;
  }): Promise<string> {
    return this.prepareWriteTx(params.sourceAddress, "resolve_event", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.eventId, { type: "u64" }),
      nativeToScVal(params.outcome, { type: "bool" }),
    ]);
  }

  async buildClaimEventTx(params: {
    sourceAddress: string;
    eventId: number;
  }): Promise<string> {
    return this.prepareWriteTx(params.sourceAddress, "claim_event", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.eventId, { type: "u64" }),
    ]);
  }

  /** Creator cancels an open event market; participants can refund 100%. */
  async buildCancelEventTx(params: {
    sourceAddress: string;
    eventId: number;
  }): Promise<string> {
    return this.prepareWriteTx(params.sourceAddress, "cancel_event", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.eventId, { type: "u64" }),
    ]);
  }

  /** Refund full stake from a cancelled (Refunded) event market. */
  async buildClaimEventRefundTx(params: {
    sourceAddress: string;
    eventId: number;
  }): Promise<string> {
    return this.prepareWriteTx(params.sourceAddress, "claim_event_refund", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.eventId, { type: "u64" }),
    ]);
  }

  async buildSellPositionTx(params: {
    sourceAddress: string;
    marketId: number;
    isYes: boolean;
    amount: number;
  }): Promise<string> {
    const scaledAmount = BigInt(
      Math.round(params.amount * STELLAR_CONFIG.priceScale)
    );
    return this.prepareWriteTx(params.sourceAddress, "sell_position", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.marketId, { type: "u64" }),
      nativeToScVal(params.isYes, { type: "bool" }),
      nativeToScVal(scaledAmount, { type: "i128" }),
    ]);
  }

  async buildSellEventPositionTx(params: {
    sourceAddress: string;
    eventId: number;
    isYes: boolean;
    amount: number;
  }): Promise<string> {
    const scaledAmount = BigInt(
      Math.round(params.amount * STELLAR_CONFIG.priceScale)
    );
    return this.prepareWriteTx(params.sourceAddress, "sell_event_position", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.eventId, { type: "u64" }),
      nativeToScVal(params.isYes, { type: "bool" }),
      nativeToScVal(scaledAmount, { type: "i128" }),
    ]);
  }

  async getMarket(marketId: number): Promise<OnChainMarket | null> {
    const raw = await this.simulateRead<Record<string, unknown>>(
      "get_market_view",
      [nativeToScVal(marketId, { type: "u64" })]
    );
    if (!raw) return null;

    const statusRaw = Array.isArray(raw.status)
      ? String(raw.status[0])
      : String(raw.status);

    return {
      id: Number(raw.id),
      assetSymbol: String(raw.asset_symbol),
      strikePrice: Number(raw.strike_price) / STELLAR_CONFIG.priceScale,
      endTime: Number(raw.end_time),
      disputeDeadline: Number(raw.dispute_deadline),
      totalYes: Number(raw.total_yes) / STELLAR_CONFIG.priceScale,
      totalNo: Number(raw.total_no) / STELLAR_CONFIG.priceScale,
      status: statusRaw as MarketStatus,
      outcome:
        raw.outcome === null || raw.outcome === undefined
          ? null
          : Boolean(raw.outcome),
      resolvedPrice:
        raw.resolved_price === null || raw.resolved_price === undefined
          ? null
          : Number(raw.resolved_price) / STELLAR_CONFIG.priceScale,
    };
  }

  async getPosition(
    marketId: number,
    userAddress: string
  ): Promise<Position | null> {
    const raw = await this.simulateRead<Record<string, unknown>>(
      "get_position_view",
      [
        nativeToScVal(marketId, { type: "u64" }),
        Address.fromString(userAddress).toScVal(),
      ]
    );
    if (!raw) return null;

    return {
      marketId,
      address: userAddress,
      yesAmount: Number(raw.yes_amount) / STELLAR_CONFIG.priceScale,
      noAmount: Number(raw.no_amount) / STELLAR_CONFIG.priceScale,
      claimed: Boolean(raw.claimed),
    };
  }

  async getEventPosition(
    eventId: number,
    userAddress: string
  ): Promise<Position | null> {
    const raw = await this.simulateRead<Record<string, unknown>>(
      "get_event_position_view",
      [
        nativeToScVal(eventId, { type: "u64" }),
        Address.fromString(userAddress).toScVal(),
      ]
    );
    if (!raw) return null;

    return {
      marketId: eventId,
      address: userAddress,
      yesAmount: Number(raw.yes_amount) / STELLAR_CONFIG.priceScale,
      noAmount: Number(raw.no_amount) / STELLAR_CONFIG.priceScale,
      claimed: Boolean(raw.claimed),
    };
  }

  async buildCreateMarketTx(params: {
    sourceAddress: string;
    assetSymbol: string;
    strikePrice: number;
    endTime: number;
  }): Promise<string> {
    const scaledStrike = BigInt(
      Math.round(params.strikePrice * STELLAR_CONFIG.priceScale)
    );
    return this.prepareWriteTx(params.sourceAddress, "create_market", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.assetSymbol, { type: "symbol" }),
      nativeToScVal(scaledStrike, { type: "i128" }),
      nativeToScVal(params.endTime, { type: "u64" }),
    ]);
  }

  async buildBuyPositionTx(params: {
    sourceAddress: string;
    marketId: number;
    isYes: boolean;
    amount: number;
  }): Promise<string> {
    const scaledAmount = BigInt(
      Math.round(params.amount * STELLAR_CONFIG.priceScale)
    );
    return this.prepareWriteTx(params.sourceAddress, "buy_position", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.marketId, { type: "u64" }),
      nativeToScVal(params.isYes, { type: "bool" }),
      nativeToScVal(scaledAmount, { type: "i128" }),
    ]);
  }

  async buildResolveTx(params: {
    sourceAddress: string;
    marketId: number;
    prices: number[];
  }): Promise<string> {
    const scaledPrices = params.prices.map((p) =>
      nativeToScVal(BigInt(Math.round(p * STELLAR_CONFIG.priceScale)), {
        type: "i128",
      })
    );
    return this.prepareWriteTx(params.sourceAddress, "resolve", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.marketId, { type: "u64" }),
      xdr.ScVal.scvVec(scaledPrices),
    ]);
  }

  async buildClaimTx(params: {
    sourceAddress: string;
    marketId: number;
  }): Promise<string> {
    return this.prepareWriteTx(params.sourceAddress, "claim", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.marketId, { type: "u64" }),
    ]);
  }

  async buildRefundTx(params: {
    sourceAddress: string;
    marketId: number;
  }): Promise<string> {
    return this.prepareWriteTx(params.sourceAddress, "refund", [
      Address.fromString(params.sourceAddress).toScVal(),
      nativeToScVal(params.marketId, { type: "u64" }),
    ]);
  }

  async submitTransaction(
    signedXdr: string
  ): Promise<{ hash: string; status: string }> {
    const tx = TransactionBuilder.fromXDR(signedXdr, this.networkPassphrase);
    const sent = await this.server.sendTransaction(tx);

    if (sent.status === "ERROR") {
      // Surface the real RPC result codes — swallowing them made submit
      // failures undiagnosable (HTTP 500 with no reason).
      let code = "unknown";
      try {
        const errResult = (
          sent as unknown as {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            errorResult: any;
          }
        ).errorResult;
        const res = errResult.result();
        code = res.switch().name; // txSuccess | txFailed | txFeeBump...
        if (code !== "txSuccess") {
          const detail = res.value();
          if (detail && typeof detail.switch === "function") {
            code = `${code}:${detail.switch().name}`; // e.g. txFailed:txNoAuth
          }
        }
      } catch {
        // keep "unknown"
      }
      throw new Error(`Transaction submission failed (${code})`);
    }

    let attempts = 0;
    while (attempts < 20) {
      const res = await this.server.getTransaction(sent.hash);
      if (res.status !== SorobanRpc.Api.GetTransactionStatus.NOT_FOUND) {
        return { hash: sent.hash, status: res.status };
      }
      await new Promise((r) => setTimeout(r, 1000));
      attempts++;
    }

    return { hash: sent.hash, status: "PENDING" };
  }
}
