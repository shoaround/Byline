import { BYLINE_REALM_PATH } from "@/lib/gno";

export interface AdenaAccount {
  address: string;
  coins: string;
  chainId: string;
  status: string;
}

interface AdenaResponse<T = unknown> {
  code: number;
  status: string;
  type: string;
  message: string;
  data: T;
}

interface AdenaWalletAPI {
  AddEstablish: (name: string) => Promise<AdenaResponse>;
  GetAccount: () => Promise<AdenaResponse<AdenaAccount>>;
  SwitchNetwork?: (chainId: string) => Promise<AdenaResponse>;
  DoContract: (params: {
    messages: Array<{
      type: "/vm.m_call";
      value: {
        caller: string;
        send: string;
        pkg_path: string;
        func: string;
        args: string[];
      };
    }>;
    gasFee?: number;
    gasWanted?: number;
    memo?: string;
  }) => Promise<AdenaResponse<{ hash?: string }>>;
}

declare global {
  interface Window {
    adena?: AdenaWalletAPI;
  }
}

export const GNO_CHAIN_ID = import.meta.env.VITE_GNO_CHAIN_ID || "gnoland-1";

export function isAdenaInstalled(): boolean {
  return typeof window !== "undefined" && Boolean(window.adena);
}

const WALLET_FLAG_KEY = "byline-wallet-connected";
const WALLET_CACHE_KEY = "byline-wallet-account";

export async function connectAdena(): Promise<AdenaAccount> {
  if (!window.adena) {
    throw new Error("Adena Wallet extension not detected. Install from adena.app.");
  }
  await window.adena.AddEstablish("Byline");
  if (window.adena.SwitchNetwork) {
    try {
      await window.adena.SwitchNetwork(GNO_CHAIN_ID);
    } catch {
      // Non-fatal if user is already on onyx-1 or custom testnet
    }
  }
  const res = await window.adena.GetAccount();
  if (!res?.data?.address) {
    throw new Error(res?.message || "Failed to read Adena account");
  }
  localStorage.setItem(WALLET_FLAG_KEY, "1");
  try {
    localStorage.setItem(WALLET_CACHE_KEY, JSON.stringify(res.data));
  } catch {
    // ignore storage errors
  }
  return res.data;
}

export function getCachedAdenaAccount(): AdenaAccount | null {
  try {
    if (localStorage.getItem(WALLET_FLAG_KEY) !== "1") return null;
    const raw = localStorage.getItem(WALLET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdenaAccount;
    return parsed?.address ? parsed : null;
  } catch {
    return null;
  }
}

export async function restoreAdenaSession(): Promise<AdenaAccount | null> {
  if (localStorage.getItem(WALLET_FLAG_KEY) !== "1") {
    return null;
  }
  // Wait briefly for browser extension injection after page reload
  for (let i = 0; i < 15 && !window.adena; i++) {
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!window.adena) return getCachedAdenaAccount();
  try {
    const res = await window.adena.GetAccount();
    if (res?.data?.address) {
      try {
        localStorage.setItem(WALLET_CACHE_KEY, JSON.stringify(res.data));
      } catch {
        // ignore
      }
      return res.data;
    }
  } catch {
    // Ignore silent restore errors
  }
  return getCachedAdenaAccount();
}

export function disconnectAdenaSession(): void {
  localStorage.removeItem(WALLET_FLAG_KEY);
  localStorage.removeItem(WALLET_CACHE_KEY);
}

export async function callBylineContract(params: {
  caller: string;
  func: string;
  args: string[];
  sendUgnot?: number;
  memo?: string;
  pkgPath?: string;
}): Promise<string> {
  if (!window.adena) {
    throw new Error("Adena Wallet is required to sign on-chain transactions.");
  }
  const send =
    params.sendUgnot && params.sendUgnot > 0 ? `${params.sendUgnot}ugnot` : "";
  const res = await window.adena.DoContract({
    messages: [
      {
        type: "/vm.m_call",
        value: {
          caller: params.caller,
          send,
          pkg_path: params.pkgPath || BYLINE_REALM_PATH,
          func: params.func,
          args: params.args,
        },
      },
    ],
    gasFee: 1000000,
    gasWanted: 25000000,
    memo: params.memo || "Byline",
  });

  if (res.status === "failure" || (res.code !== 0 && res.code !== 200)) {
    throw new Error(res.message || "Transaction rejected or failed");
  }
  return res.data?.hash || "submitted";
}

export async function callBylineBatchContract(params: {
  caller: string;
  calls: Array<{ pkgPath?: string; func: string; args: string[]; sendUgnot?: number }>;
  memo?: string;
}): Promise<string> {
  if (!window.adena) {
    throw new Error("Adena Wallet is required to sign on-chain transactions.");
  }
  const messages = params.calls.map((c) => ({
    type: "/vm.m_call" as const,
    value: {
      caller: params.caller,
      send: c.sendUgnot && c.sendUgnot > 0 ? `${c.sendUgnot}ugnot` : "",
      pkg_path: c.pkgPath || BYLINE_REALM_PATH,
      func: c.func,
      args: c.args,
    },
  }));
  const res = await window.adena.DoContract({
    messages,
    gasFee: 1000000,
    gasWanted: 35000000,
    memo: params.memo || "Byline",
  });
  if (res.status === "failure" || (res.code !== 0 && res.code !== 200)) {
    throw new Error(res.message || "Transaction rejected or failed");
  }
  return res.data?.hash || "submitted";
}
