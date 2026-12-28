"use client";

/**
 * Real on-chain transaction helpers.
 *
 * Flow: build unsigned XDR server-side (keeps contract IDs and RPC config
 * private), ask the user's wallet to sign (real wallet popup = real
 * confirmation), then submit through the internal proxy and poll for the
 * result. The UI only updates the pool after the network confirms success —
 * no more "bought" out of nowhere.
 */

import { Networks } from "@creit.tech/stellar-wallets-kit/types";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { ensureKit } from "@/lib/walletKit";

/** Submit a signed XDR via the internal proxy and wait for confirmation. */
async function submitSignedXdr(signedXdr: string): Promise<{
  hash: string;
  status: string;
}> {
  const res = await fetch("/api/tx/submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ signedXdr }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Submit failed (HTTP ${res.status})`);
  }
  return res.json();
}

export interface BuyParams {
  sourceAddress: string;
  marketId: number;
  isYes: boolean;
  amount: number;
}

/**
 * Full buy flow:
 * 1. Build the unsigned buy_position XDR (server-side via proxy)
 * 2. Wallet sign — the user sees and approves the REAL transaction
 *    (amount, destination contract) in their wallet popup
 * 3. Submit + wait for ledger confirmation
 * Throws on user rejection or on-chain failure.
 */
export async function buyPositionOnChain(params: BuyParams): Promise<{
  hash: string;
  status: string;
}> {
  // 1. Build unsigned XDR
  const buildRes = await fetch("/api/tx/build-buy", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };

  // 2. Wallet sign (real confirmation popup — user can reject here)
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });

  // 3. Submit and wait for confirmation
  return submitSignedXdr(signedTxXdr);
}

export async function claimOnChain(params: {
  sourceAddress: string;
  marketId: number;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-claim", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

/**
 * One-click USDC trustline creation (change_trust) — wallet signs, done.
 * Needed because Freighter's asset search only lists verified mainnet
 * assets; a Testnet SAC trustline can't be added from the UI search.
 */
export async function createUsdcTrustline(sourceAddress: string): Promise<{
  hash: string;
  status: string;
}> {
  const buildRes = await fetch("/api/trustline/build-usdc", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sourceAddress }),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

export interface CreateMarketParams {
  sourceAddress: string;
  assetSymbol: string;
  strikePrice: number;
  endTime: number;
}

/**
 * Create a new market on-chain — anyone with a wallet can create one.
 * The wallet signs a real create_market invocation; the new market id is
 * derived from the returned tx hash by re-reading market count client-side.
 */
export async function createMarketOnChain(
  params: CreateMarketParams
): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-create", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

export interface CreateEventParams {
  sourceAddress: string;
  question: string;
  endTime: number;
}

/** Create a free-form (Polymarket-style) event market on-chain. */
export async function createEventMarketOnChain(
  params: CreateEventParams
): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-create-event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

/** Buy YES/NO on an event market. */
export async function buyEventPositionOnChain(params: {
  sourceAddress: string;
  eventId: number;
  isYes: boolean;
  amount: number;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-buy-event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

/** Sell (exit) part or all of a position on a price market before it ends. */
export async function sellPositionOnChain(params: {
  sourceAddress: string;
  marketId: number;
  isYes: boolean;
  amount: number;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-sell", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

/** Creator resolves an event market with a news/source URL as evidence. */
export async function resolveEventOnChain(params: {
  sourceAddress: string;
  eventId: number;
  outcome: boolean;
  evidenceUrl: string;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-resolve-event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sourceAddress: params.sourceAddress,
      eventId: params.eventId,
      outcome: params.outcome,
    }),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  const result = await submitSignedXdr(signedTxXdr);
  // Evidence URL is posted off-chain after the on-chain resolution succeeds.
  if (result.status === "SUCCESS" && params.evidenceUrl) {
    await fetch(`/api/events/${params.eventId}/resolve-note`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ evidenceUrl: params.evidenceUrl }),
    }).catch(() => {});
  }
  return result;
}

/** Winner claims a proportional payout from a resolved event market. */
export async function claimEventOnChain(params: {
  sourceAddress: string;
  eventId: number;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-claim-event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sourceAddress: params.sourceAddress,
      eventId: params.eventId,
    }),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

/** Creator cancels an open event market — participants can then refund. */
export async function cancelEventOnChain(params: {
  sourceAddress: string;
  eventId: number;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-cancel-event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sourceAddress: params.sourceAddress,
      eventId: params.eventId,
    }),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

/** Refund full stake from a cancelled (Refunded) event market. */
export async function claimEventRefundOnChain(params: {
  sourceAddress: string;
  eventId: number;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-claim-event-refund", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sourceAddress: params.sourceAddress,
      eventId: params.eventId,
    }),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}

/**
 * Resolve a hedging (price) market on-chain. Anyone may trigger resolution
 * after end_time, but the outcome is objective: the contract takes the
 * median of the submitted oracle prices and trips the circuit breaker
 * (Disputed) if their spread exceeds max_deviation_bps.
 */
export async function resolveMarketOnChain(params: {
  sourceAddress: string;
  marketId: number;
  assetSymbol: string;
}): Promise<{
  hash: string;
  status: string;
  consensus?: { medianPrice: number; spreadBps: number; breakerTripped: boolean };
}> {
  const buildRes = await fetch("/api/tx/build-resolve", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sourceAddress: params.sourceAddress,
      marketId: params.marketId,
      assetSymbol: params.assetSymbol,
    }),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr, consensus } = (await buildRes.json()) as {
    xdr: string;
    consensus?: { medianPrice: number; spreadBps: number; breakerTripped: boolean };
  };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  const result = await submitSignedXdr(signedTxXdr);
  return { ...result, consensus };
}
export async function sellEventPositionOnChain(params: {
  sourceAddress: string;
  eventId: number;
  isYes: boolean;
  amount: number;
}): Promise<{ hash: string; status: string }> {
  const buildRes = await fetch("/api/tx/build-sell-event", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!buildRes.ok) {
    const body = (await buildRes.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? `Build failed (HTTP ${buildRes.status})`);
  }
  const { xdr } = (await buildRes.json()) as { xdr: string };
  ensureKit();
  const { signedTxXdr } = await StellarWalletsKit.signTransaction(xdr, {
    networkPassphrase: Networks.TESTNET,
    address: params.sourceAddress,
  });
  return submitSignedXdr(signedTxXdr);
}
