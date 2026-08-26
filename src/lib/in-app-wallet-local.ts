import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { isAddress } from "viem";

const LOCAL_WALLET_KEY_STORAGE = "workchain_local_inapp_wallet_pk_v1";

export interface LocalInAppWallet {
  address: string;
  privateKey: string;
  isImported: boolean;
}

// Get or generate sovereign in-app wallet held strictly in user's browser storage
export function getOrCreateLocalWallet(): LocalInAppWallet {
  if (typeof window === "undefined") {
    return { address: "", privateKey: "", isImported: false };
  }

  try {
    const stored = localStorage.getItem(LOCAL_WALLET_KEY_STORAGE);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.privateKey) {
        const account = privateKeyToAccount(parsed.privateKey as `0x${string}`);
        return {
          address: account.address.toLowerCase(),
          privateKey: parsed.privateKey,
          isImported: !!parsed.isImported,
        };
      }
    }
  } catch (err) {
    console.warn("Could not read local wallet storage:", err);
  }

  // Generate new client-side private key
  const pk = generatePrivateKey();
  const account = privateKeyToAccount(pk);
  const wallet: LocalInAppWallet = {
    address: account.address.toLowerCase(),
    privateKey: pk,
    isImported: false,
  };

  try {
    localStorage.setItem(LOCAL_WALLET_KEY_STORAGE, JSON.stringify(wallet));
  } catch {}

  return wallet;
}

// Import external private key or EVM address into local browser storage
export function importLocalWalletKey(rawInput: string): LocalInAppWallet {
  const trimmed = rawInput.trim();
  let pk: string;
  let isCustomKey = true;

  if (trimmed.startsWith("0x") && trimmed.length === 66) {
    pk = trimmed;
  } else if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    pk = `0x${trimmed}`;
  } else if (isAddress(trimmed)) {
    // Address only - keep existing pk or generate one tied to address view
    const existing = getOrCreateLocalWallet();
    const updated: LocalInAppWallet = {
      address: trimmed.toLowerCase(),
      privateKey: existing.privateKey,
      isImported: true,
    };
    localStorage.setItem(LOCAL_WALLET_KEY_STORAGE, JSON.stringify(updated));
    return updated;
  } else {
    throw new Error("Invalid format. Enter a 64-character private key (0x...) or EVM address.");
  }

  const account = privateKeyToAccount(pk as `0x${string}`);
  const wallet: LocalInAppWallet = {
    address: account.address.toLowerCase(),
    privateKey: pk,
    isImported: isCustomKey,
  };

  localStorage.setItem(LOCAL_WALLET_KEY_STORAGE, JSON.stringify(wallet));
  return wallet;
}
