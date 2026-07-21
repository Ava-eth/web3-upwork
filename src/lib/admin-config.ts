// Admin wallet allowlist is loaded from the database at runtime (see
// `listAdmins` in admin.functions.ts). The bootstrap admin is kept here as a
// fallback so the panel is never locked out if the DB call fails.
// Real security check happens server-side (see admin.functions.ts).
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listAdmins } from "@/lib/admin.functions";

export const BOOTSTRAP_ADMIN_WALLETS = [
  "0xC928E0e89F1267A5bd7bF900536884441D4b8E30",
].map((a) => a.toLowerCase());

// WalletConnect Project ID - IMPORTANT: Replace with your own from https://cloud.walletconnect.com
export const WALLETCONNECT_PROJECT_ID = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "demo";

let cachedAdmins: string[] = [...BOOTSTRAP_ADMIN_WALLETS];
const listeners = new Set<(list: string[]) => void>();

export function getAdminList(): string[] {
  return cachedAdmins;
}

export function setAdminList(list: string[]) {
  cachedAdmins = list.map((a) => a.toLowerCase());
  listeners.forEach((cb) => cb(cachedAdmins));
}

export function isAdminAddress(address: string | undefined | null): boolean {
  if (!address) return false;
  return cachedAdmins.includes(address.toLowerCase());
}

/** Hook: keeps the admin allowlist in sync with the database. */
export function useAdminList() {
  const load = useServerFn(listAdmins);
  const [admins, setAdmins] = useState<string[]>(cachedAdmins);

  useEffect(() => {
    const onChange = (list: string[]) => setAdmins(list);
    listeners.add(onChange);
    let cancelled = false;
    load()
      .then((res) => {
        if (cancelled) return;
        const list = (res.admins ?? []).map((a: { address: string }) =>
          a.address.toLowerCase(),
        );
        // Merge with bootstrap so we never lock out
        const merged = Array.from(new Set([...BOOTSTRAP_ADMIN_WALLETS, ...list]));
        setAdminList(merged);
      })
      .catch(() => {
        // keep cached/bootstrap
      });
    return () => {
      cancelled = true;
      listeners.delete(onChange);
    };
  }, [load]);

  return admins;
}

// Demo project ID — real users need to register at cloud.walletconnect.com.
// Using "demo" causes WalletConnect to fail; MetaMask/injected still works.
export const WALLETCONNECT_PROJECT_ID = "demo";
