import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listAdmins } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";

export const BOOTSTRAP_ADMIN_WALLETS = [
  "0x8Df0934c360A534f720f9A1dbE2Cae780c05B432",
  "0xC928E0e89F1267A5bd7bF900536884441D4b8E30",
  "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
].map((a) => a.toLowerCase());

export const ADMIN_MASTER_SECRET = "workchain2026";

const LOCAL_ADMINS_KEY = "workchain.admin.allowlist";

function getLocalAdmins(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_ADMINS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addLocalAdmin(address: string): void {
  if (typeof window === "undefined" || !address) return;
  const list = Array.from(new Set([...getLocalAdmins(), address.toLowerCase()]));
  localStorage.setItem(LOCAL_ADMINS_KEY, JSON.stringify(list));
  setAdminList(list);
}

export const WALLETCONNECT_PROJECT_ID = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "3a8170812b534d0ff9d794f19a901d64";

let cachedAdmins: string[] = Array.from(new Set([...BOOTSTRAP_ADMIN_WALLETS, ...getLocalAdmins()]));
const listeners = new Set<(list: string[]) => void>();

export function getAdminList(): string[] {
  return cachedAdmins;
}

export function setAdminList(list: string[]) {
  cachedAdmins = Array.from(new Set([...BOOTSTRAP_ADMIN_WALLETS, ...getLocalAdmins(), ...list.map((a) => a.toLowerCase())]));
  listeners.forEach((cb) => cb(cachedAdmins));
}

export function isAdminAddress(address: string | undefined | null): boolean {
  if (!address) return false;
  const norm = address.toLowerCase();
  return (
    BOOTSTRAP_ADMIN_WALLETS.includes(norm) ||
    getLocalAdmins().includes(norm) ||
    cachedAdmins.includes(norm)
  );
}

/** Hook: keeps the admin allowlist in sync with all sources */
export function useAdminList() {
  const load = useServerFn(listAdmins);
  const [admins, setAdmins] = useState<string[]>(() => Array.from(new Set([...BOOTSTRAP_ADMIN_WALLETS, ...getLocalAdmins()])));

  useEffect(() => {
    const onChange = (list: string[]) => setAdmins(list);
    listeners.add(onChange);
    let cancelled = false;

    // Direct Supabase Client Query
    void Promise.resolve(supabase
      .from("admin_wallets")
      .select("address")
      .then(({ data, error }) => {
        if (!cancelled && !error && data) {
          const list = data.map((a) => a.address.toLowerCase());
          setAdminList(list);
        }
      }))
      .catch(() => {});

    // Server Function Query
    load()
      .then((res) => {
        if (cancelled) return;
        const list = (res?.admins ?? []).map((a: { address: string }) =>
          a.address.toLowerCase(),
        );
        const merged = Array.from(new Set([...BOOTSTRAP_ADMIN_WALLETS, ...getLocalAdmins(), ...list]));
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
