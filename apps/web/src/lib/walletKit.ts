import {
  StellarWalletsKit,
} from "@creit.tech/stellar-wallets-kit/sdk";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import { Networks } from "@creit.tech/stellar-wallets-kit/types";

/**
 * Single lazy-init point for the SEP-43 wallet kit.
 *
 * The kit must NEVER be constructed at module top level: wallet modules
 * touch `window`, and these imports are part of the server bundle for
 * pages using WalletProvider — top-level init crashes SSR with
 * "window is not defined" and kills the whole Node process.
 */
let kitReady = false;

export function ensureKit(): void {
  if (kitReady) return;
  StellarWalletsKit.init({
    modules: defaultModules(),
    network: Networks.TESTNET,
  });
  kitReady = true;
}
