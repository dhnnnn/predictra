"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { StellarWalletsKit } from "@creit.tech/stellar-wallets-kit/sdk";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import { Networks } from "@creit.tech/stellar-wallets-kit/types";
import { selectedModuleId } from "@creit.tech/stellar-wallets-kit/state";

// Configure the kit once: every SEP-43 wallet + Freighter, Testnet by default.
StellarWalletsKit.init({
  modules: defaultModules(),
  network: Networks.TESTNET,
});

const ADDR_KEY = "predictra.address";
const WALLET_KEY = "predictra.wallet";

interface WalletState {
  address: string | null;
  walletId: string | null;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
}

const WalletContext = createContext<WalletState | null>(null);

function shortAddr(a: string): string {
  return a.length > 13 ? `${a.slice(0, 5)}…${a.slice(-4)}` : a;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  // Restore previous session on mount
  useEffect(() => {
    const savedAddr = localStorage.getItem(ADDR_KEY);
    const savedWallet = localStorage.getItem(WALLET_KEY);
    if (savedAddr && savedWallet) {
      try {
        StellarWalletsKit.setWallet(savedWallet);
        setAddress(savedAddr);
        setWalletId(savedWallet);
      } catch {
        localStorage.removeItem(ADDR_KEY);
        localStorage.removeItem(WALLET_KEY);
      }
    }
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    try {
      // Opens the kit modal: user picks Freighter / xBull / Lobstr / Hana /
      // MetaMask (Snap) / … and approves access. Resolves with the address.
      const { address: a } = await StellarWalletsKit.authModal();
      const wid = selectedModuleId.value ?? "";
      localStorage.setItem(ADDR_KEY, a);
      localStorage.setItem(WALLET_KEY, wid);
      setAddress(a);
      setWalletId(wid);
    } catch (err) {
      // User closed the modal — silently ignore other failures too;
      // connection is optional everywhere in the app.
      console.debug("wallet connect cancelled/failed", err);
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      await StellarWalletsKit.disconnect();
    } catch {
      // ignore
    }
    localStorage.removeItem(ADDR_KEY);
    localStorage.removeItem(WALLET_KEY);
    setAddress(null);
    setWalletId(null);
  }, []);

  const value = useMemo(
    () => ({ address, walletId, connecting, connect, disconnect }),
    [address, walletId, connecting, connect, disconnect]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside <WalletProvider>");
  return ctx;
}

export { shortAddr };
