import { Elysia, t } from "elysia";
import { getSorobanClient } from "../services/soroban";
import { env } from "../config/env";

/**
 * Build a change_trust operation XDR so users can add a USDC (SAC) trustline
 * from the app with one wallet signature — Freighter's asset search only
 * lists verified mainnet assets, so testnet SAC trustlines need this path.
 */
export const trustlineRoutes = new Elysia({ prefix: "/trustline" }).post(
  "/build-usdc",
  async ({ body, set }) => {
    const { TransactionBuilder, Operation, Asset, BASE_FEE } = await import(
      "@stellar/stellar-sdk"
    );
    const sorobanClient = await getSorobanClient();
    const account = await sorobanClient.server
      .getAccount(body.sourceAddress)
      .catch(() => null);
    if (!account) {
      set.status = 400;
      return { error: "Account not found on Testnet (needs funding first)" };
    }

    // USDC issuer from config (env var or the deployed Testnet SAC issuer).
    const issuer =
      process.env.USDC_ISSUER ??
      "GADMJ2H6ASNRPWLV7KG3S7HDRSV5SLGL27RBPXR6EDOHPG4UOSKMDIDQ";
    const usdc = new Asset("USDC", issuer);

    const tx = new TransactionBuilder(account, {
      fee: BASE_FEE,
      networkPassphrase: sorobanClient.networkPassphrase,
    })
      .addOperation(Operation.changeTrust({ asset: usdc }))
      .setTimeout(60)
      .build();

    // NOTE: no Soroban prepareTransaction here — change_trust is a classic
    // Stellar operation (no contract auth), and Soroban RPC's simulation
    // rejects classic op types. The unsigned envelope is safe to sign as-is.
    return { xdr: tx.toXDR() };
  },
  {
    body: t.Object({
      sourceAddress: t.String(),
    }),
  }
);
