// Admin wallet allowlist is loaded from the database at runtime (see
// `listAdmins` in admin.functions.ts). The bootstrap admin is kept here as a
// fallback so the panel is never locked out if the DB call fails.
// Real security check happens server-side (see admin.functions.ts).
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listAdmins } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";

export const BOOTSTRAP_ADMIN_WALLETS = [
  "0x8Df0934c360A534f720f9A1dbE2Cae780c05B432",
  "0xC928E0e89F1267A5bd7bF900536884441D4b8E30",
  "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
].map((a) => a.toLowerCase());

// WalletConnect Project ID - supports cloud project id or reliable default fallback
export const WALLETCONNECT_PROJECT_ID = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "3a8170812b534d0ff9d794f19a901d64";

let cachedAdmins: string[] = [...BOOTSTRAP_ADMIN_WALLETS];
const listeners = new Set<(list: string[]) => void>();

export function getAdminList(): string[] {
  return cachedAdmins;
}

export function setAdminList(list: string[]) {
  cachedAdmins = Array.from(new Set([...BOOTSTRAP_ADMIN_WALLETS, ...list.map((a) => a.toLowerCase())]));
  listeners.forEach((cb) => cb(cachedAdmins));
}

export function isAdminAddress(address: string | undefined | null): boolean {
  if (!address) return false;
  return cachedAdmins.includes(address.toLowerCase());
}

/** Hook: keeps the admin allowlist in sync with the database for all added secondary admins. */
export function useAdminList() {
  const load = useServerFn(listAdmins);
  const [admins, setAdmins] = useState<string[]>(cachedAdmins);

  useEffect(() => {
    const onChange = (list: string[]) => setAdmins(list);
    listeners.add(onChange);
    let cancelled = false;

    // Direct Supabase Client Query for instantaneous client-side allowlist sync
    supabase
      .from("admin_wallets")
      .select("address")
      .then(({ data, error }) => {
        if (!cancelled && !error && data) {
          const list = data.map((a) => a.address.toLowerCase());
          setAdminList(list);
        }
      })
      .catch(() => {});

    // Server Function Query
    load()
      .then((res) => {
        if (cancelled) return;
        const list = (res.admins ?? []).map((a: { address: string }) =>
          a.address.toLowerCase(),
        );
        const merged = Array.from(new Set([...BOOTSTRAP_ADMIN_WALLETS, ...list]));
        setAdminList(merged);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      listeners.delete(onChange);
    };
  }, [load]);

  return admins;
}
