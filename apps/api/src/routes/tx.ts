import { Elysia, t } from "elysia";
import { getSorobanClient } from "../services/soroban";
import { getOracleConsensus } from "../services/oracle-aggregator";
import { env } from "../config/env";

export const txRoutes = new Elysia({ prefix: "/tx" })
  .post(
    "/build-create",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildCreateMarketTx({
        sourceAddress: body.sourceAddress,
        assetSymbol: body.assetSymbol,
        strikePrice: body.strikePrice,
        endTime: body.endTime,
      });
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        assetSymbol: t.String({ maxLength: 12 }),
        strikePrice: t.Number(),
        endTime: t.Number(),
      }),
    }
  )
  .post(
    "/build-create-event",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildCreateEventMarketTx({
        sourceAddress: body.sourceAddress,
        question: body.question,
        endTime: body.endTime,
      });
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        question: t.String({ maxLength: 200 }),
        endTime: t.Number(),
      }),
    }
  )
  .post(
    "/build-buy-event",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildBuyEventPositionTx({
        sourceAddress: body.sourceAddress,
        eventId: body.eventId,
        isYes: body.isYes,
        amount: body.amount,
      });
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        eventId: t.Number(),
        isYes: t.Boolean(),
        amount: t.Number(),
      }),
    }
  )
  .post(
    "/build-buy",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildBuyPositionTx(body);
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        marketId: t.Number(),
        isYes: t.Boolean(),
        amount: t.Number(),
      }),
    }
  )
  .post(
    "/build-sell",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildSellPositionTx(body);
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        marketId: t.Number(),
        isYes: t.Boolean(),
        amount: t.Number(),
      }),
    }
  )
  .post(
    "/build-sell-event",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildSellEventPositionTx(body);
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        eventId: t.Number(),
        isYes: t.Boolean(),
        amount: t.Number(),
      }),
    }
  )
  .post(
    "/build-resolve",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const consensus = getOracleConsensus(body.assetSymbol);
      const prices = consensus.readings.map((r) => r.price);
      const xdr = await sorobanClient.buildResolveTx({
        sourceAddress: body.sourceAddress,
        marketId: body.marketId,
        prices,
      });
      return { xdr, consensus };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        marketId: t.Number(),
        assetSymbol: t.String(),
      }),
    }
  )
  .post(
    "/build-resolve-event",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildResolveEventTx({
        sourceAddress: body.sourceAddress,
        eventId: body.eventId,
        outcome: body.outcome,
      });
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        eventId: t.Number(),
        outcome: t.Boolean(),
      }),
    }
  )
  .post(
    "/build-cancel-event",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildCancelEventTx({
        sourceAddress: body.sourceAddress,
        eventId: body.eventId,
      });
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        eventId: t.Number(),
      }),
    }
  )
  .post(
    "/build-claim-event-refund",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildClaimEventRefundTx({
        sourceAddress: body.sourceAddress,
        eventId: body.eventId,
      });
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        eventId: t.Number(),
      }),
    }
  )
  .post(
    "/build-claim-event",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildClaimEventTx({
        sourceAddress: body.sourceAddress,
        eventId: body.eventId,
      });
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        eventId: t.Number(),
      }),
    }
  )
  .post(
    "/build-claim",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildClaimTx(body);
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        marketId: t.Number(),
      }),
    }
  )
  .post(
    "/build-refund",
    async ({ body, set }) => {
      if (!env.marketContractId) {
        set.status = 400;
        return { error: "MARKET_CONTRACT_ID is not configured" };
      }
      const sorobanClient = await getSorobanClient();
      const xdr = await sorobanClient.buildRefundTx(body);
      return { xdr };
    },
    {
      body: t.Object({
        sourceAddress: t.String(),
        marketId: t.Number(),
      }),
    }
  )
  .post(
    "/submit",
    async ({ body }) => {
      const sorobanClient = await getSorobanClient();
      // submitTransaction validates the XDR, sends it to the Testnet RPC and
      // polls getTransaction until SUCCESS/ERROR (or ~20s timeout -> PENDING).
      return sorobanClient.submitTransaction(body.signedXdr);
    },
    {
      body: t.Object({
        signedXdr: t.String(),
      }),
    }
  );
