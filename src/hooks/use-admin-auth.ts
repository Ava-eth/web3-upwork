import { useCallback, useState } from "react";
import { useAccount, useSignMessage } from "wagmi";
import { isAdminAddress, useAdminList } from "@/lib/admin-config";


type AdminAuth = {
  address: string;
  message: string;
  signature: `0x${string}`;
};

const STORAGE_KEY = "revoke_admin_auth";
const MAX_AGE_MS = 9 * 60 * 1000; // refresh before the 10-minute server-side window

function readStored(address: string): AdminAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminAuth & { savedAt: number };
    if (parsed.address.toLowerCase() !== address.toLowerCase()) return null;
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) return null;
    return { address: parsed.address, message: parsed.message, signature: parsed.signature };
  } catch {
    return null;
  }
}

export function useAdminAuth() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const [signing, setSigning] = useState(false);
  useAdminList(); // keeps the client allowlist in sync with the DB
  const isAdmin = isConnected && isAdminAddress(address);


  const getAuth = useCallback(async (): Promise<AdminAuth> => {
    if (!address) throw new Error("Wallet not connected");
    const cached = readStored(address);
    if (cached) return cached;
    setSigning(true);
    try {
      const message = `Revoke Admin\naddress=${address}\nts=${Date.now()}`;
      const signature = await signMessageAsync({ message });
      const auth: AdminAuth = { address, message, signature };
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...auth, savedAt: Date.now() }),
      );
      return auth;
    } finally {
      setSigning(false);
    }
  }, [address, signMessageAsync]);

  return { address, isConnected, isAdmin, signing, getAuth };
}
