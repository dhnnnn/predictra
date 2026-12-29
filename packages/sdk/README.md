# @predictra/sdk

TypeScript SDK for the Predictra Soroban market contract
([source](https://github.com/dhnnnn/predictra/tree/main/packages/contracts)).

`PredictraClient` wraps Soroban RPC reads (markets, events, positions) and
builds unsigned `XDR` transactions for every contract entrypoint — create and
buy markets and community events, resolve, claim, cancel + refund, and exit
anytime via sell. The web app signs these XDRs with the user's wallet
(Freighter/Albedo) and submits them; the SDK never holds keys.

Used by `apps/web` through the server-side proxy routes in `apps/api`
(`/tx/build-*`). The browser never talks to Soroban RPC or the API directly.

```ts
import { PredictraClient } from "@predictra/sdk";

const client = new PredictraClient({
  rpcUrl: "https://soroban-testnet.stellar.org",
  contractId: "CBN2CPIYH24TFRSYH4NTY345J56BVXG5EWOVZFNQOWK3H5RTZYRL5KZE",
  networkPassphrase: "Test SDF Network ; September 2015",
});

const market = await client.getMarket(1);
const xdr = await client.buildBuyPositionTx({
  sourceAddress: "G…",
  marketId: 1,
  isYes: true,
  amount: 10_0000000, // 10 USDC, 1e7 scale
});
```

Price scale is `1e7` throughout (`packages/shared/src/config.ts`).
