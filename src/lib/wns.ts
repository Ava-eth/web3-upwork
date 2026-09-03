/**
 * Work Name Service (WNS) — second-level `.work` names on Workchain (chainId 1114).
 *
 * Registry: MVP testnet deploy. Names are keyed by keccak256(bytes(label)), so labels
 * must be canonicalized client-side before hashing or submitting.
 */

import { keccak256, toBytes, formatEther, parseEther, getAddress, type Address } from "viem";
import { l2Client, L2, assertContractDeployed, ContractUnavailableError } from "./l2-chain";
import { supabase } from "@/integrations/supabase/client";

const env = (typeof import.meta !== "undefined" && import.meta?.env ? import.meta.env : (typeof process !== "undefined" ? process.env : {})) as Record<string, string | undefined>;

export const WNS_ADDRESS = getAddress(
  (env?.["VITE_WNS_ADDRESS"] ?? "0x7fb890779965f0131c31691060010a92492ec918") as Address,
);

export const WNS_TLD = "work";
export const MIN_DURATION_SECONDS = 30 * 24 * 60 * 60;
export const YEAR_SECONDS = 365 * 24 * 60 * 60;
export const MAX_DURATION_SECONDS = 10 * YEAR_SECONDS;

export const isWnsConfigured = !!WNS_ADDRESS && WNS_ADDRESS.startsWith("0x") && WNS_ADDRESS.length === 42;

export const WNS_ABI = [
  {
    type: "function",
    name: "register",
    stateMutability: "payable",
    inputs: [
      { name: "label", type: "string" },
      { name: "registrant", type: "address" },
      { name: "duration", type: "uint64" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "renew",
    stateMutability: "payable",
    inputs: [
      { name: "nameHash", type: "bytes32" },
      { name: "duration", type: "uint64" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "setResolver",
    stateMutability: "nonpayable",
    inputs: [
      { name: "nameHash", type: "bytes32" },
      { name: "resolver", type: "address" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "recordOf",
    stateMutability: "view",
    inputs: [{ name: "nameHash", type: "bytes32" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "owner", type: "address" },
          { name: "resolver", type: "address" },
          { name: "expiresAt", type: "uint64" },
        ],
      },
    ],
  },
  { type: "function", name: "pricePerYear", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { type: "function", name: "treasury", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "owner", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
] as const;

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as Address;

/** Lowercase, strip an optional `.work` suffix and surrounding whitespace. */
export function normalizeLabel(input: string): string {
  return input.trim().toLowerCase().replace(/\.work$/, "");
}

/** MVP policy: a-z, 0-9 and hyphens, 3–63 chars, no leading/trailing hyphen. */
export function validateLabel(input: string): string | null {
  const label = normalizeLabel(input);
  if (!label) return "Enter a name.";
  if (label.length < 3) return "Names must be at least 3 characters.";
  if (label.length > 63) return "Names must be 63 characters or fewer.";
  if (!/^[a-z0-9-]+$/.test(label)) return "Use lowercase letters, numbers and hyphens only.";
  if (label.startsWith("-") || label.endsWith("-")) return "Names cannot start or end with a hyphen.";
  return null;
}

export function labelhash(label: string): `0x${string}` {
  return keccak256(toBytes(normalizeLabel(label)));
}

export function fullName(label: string): string {
  return `${normalizeLabel(label)}.${WNS_TLD}`;
}

export type NameRecord = {
  label: string;
  name: string;
  nameHash: `0x${string}`;
  owner: Address;
  resolver: Address;
  expiresAt: number;
  /** Registered and not expired. */
  taken: boolean;
  available: boolean;
};

export async function lookupName(label: string): Promise<NameRecord> {
  const nameHash = labelhash(label);
  let rawRecord: any;
  try {
    rawRecord = await l2Client.readContract({
      address: WNS_ADDRESS,
      abi: WNS_ABI,
      functionName: "recordOf",
      args: [nameHash],
    });
  } catch (e: any) {
    console.warn("WNS read query notice:", e);
    // Return empty available record instead of crashing page
    return {
      label: normalizeLabel(label),
      name: fullName(label),
      nameHash,
      owner: ZERO_ADDRESS,
      resolver: ZERO_ADDRESS,
      expiresAt: 0,
      taken: false,
      available: true,
    };
  }

  const owner: Address = (Array.isArray(rawRecord) ? rawRecord[0] : rawRecord?.owner) ?? ZERO_ADDRESS;
  const resolver: Address = (Array.isArray(rawRecord) ? rawRecord[1] : rawRecord?.resolver) ?? ZERO_ADDRESS;
  const expiresAt = Number(Array.isArray(rawRecord) ? rawRecord[2] : rawRecord?.expiresAt ?? 0n);
  const taken = owner !== ZERO_ADDRESS && expiresAt * 1000 > Date.now();

  return {
    label: normalizeLabel(label),
    name: fullName(label),
    nameHash,
    owner,
    resolver,
    expiresAt,
    taken,
    available: !taken,
  };
}

export async function getPricePerYear(): Promise<bigint> {
  const fallback = parseEther("1.0");
  try {
    await assertContractDeployed(WNS_ADDRESS, "The Workchain WNS registry");
    const val = (await l2Client.readContract({
      address: WNS_ADDRESS,
      abi: WNS_ABI,
      functionName: "pricePerYear",
    })) as bigint;
    return val && val > 0n ? val : fallback;
  } catch (e: any) {
    return fallback;
  }
}

/** Contract charges pricePerYear * duration / 365 days, rounded up to ensure fee is satisfied. */
export function feeFor(pricePerYear: bigint, durationSeconds: number): bigint {
  const dur = BigInt(durationSeconds);
  const year = BigInt(YEAR_SECONDS);
  return (pricePerYear * dur + year - 1n) / year;
}

export function formatWorkAmount(wei: bigint): string {
  const value = Number(formatEther(wei));
  return value.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

export const parseWorkAmount = parseEther;

export function formatExpiry(expiresAt: number): string {
  if (!expiresAt) return "—";
  return new Date(expiresAt * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export const WNS_CHAIN_ID = L2.chainId;

const SAVED_NAMES_KEY = "workchain.wns.names";
const PREFERRED_NAME_KEY = "workchain.wns.preferred";
const ACTIVE_WALLET_KEY = "workchain.wns.active";

/**
 * All browser-side WNS state is scoped to a wallet address. Without scoping,
 * a second wallet connected in the same browser would inherit the first
 * wallet's .work identity.
 */
function scopedKey(base: string, address?: string | null): string | null {
  const addr = (address ?? getActiveWnsWallet())?.toLowerCase();
  if (!addr) return null;
  return `${base}:${addr}`;
}

export function getActiveWnsWallet(): string | null {
  if (typeof window === "undefined") return null;
  const addr = window.localStorage.getItem(ACTIVE_WALLET_KEY);
  return addr ? addr.toLowerCase() : null;
}

/** Called by the wallet layer whenever the connected account changes. */
export function setActiveWnsWallet(address: string | null | undefined): void {
  if (typeof window === "undefined") return;
  const next = address ? address.toLowerCase() : null;
  const prev = getActiveWnsWallet();
  // Legacy unscoped keys cannot be attributed to a wallet safely — drop them.
  window.localStorage.removeItem(SAVED_NAMES_KEY);
  window.localStorage.removeItem(PREFERRED_NAME_KEY);
  if (next) window.localStorage.setItem(ACTIVE_WALLET_KEY, next);
  else window.localStorage.removeItem(ACTIVE_WALLET_KEY);
  if (prev !== next) window.dispatchEvent(new Event("workchain:wns-updated"));
}

/** Names registered from this browser by the given (or active) wallet. Ownership is always rechecked on-chain. */
export function getSavedWnsLabels(address?: string | null): string[] {
  if (typeof window === "undefined") return [];
  const key = scopedKey(SAVED_NAMES_KEY, address);
  if (!key) return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.map(String).map(normalizeLabel).filter((label) => !validateLabel(label)) : [];
  } catch {
    return [];
  }
}

export function rememberWnsLabel(label: string, address?: string | null): void {
  if (typeof window === "undefined") return;
  const normalized = normalizeLabel(label);
  if (validateLabel(normalized)) return;
  const key = scopedKey(SAVED_NAMES_KEY, address);
  if (!key) return;
  const labels = Array.from(new Set([normalized, ...getSavedWnsLabels(address)]));
  window.localStorage.setItem(key, JSON.stringify(labels));
  if (!getPreferredWnsLabel(address)) setPreferredWnsLabel(normalized, address);
  window.dispatchEvent(new Event("workchain:wns-updated"));
}

export function getPreferredWnsLabel(address?: string | null): string | null {
  if (typeof window === "undefined") return null;
  const key = scopedKey(PREFERRED_NAME_KEY, address);
  if (!key) return null;
  const label = normalizeLabel(window.localStorage.getItem(key) ?? "");
  return label && !validateLabel(label) ? label : null;
}

export function setPreferredWnsLabel(label: string, address?: string | null): void {
  if (typeof window === "undefined") return;
  const normalized = normalizeLabel(label);
  if (validateLabel(normalized)) return;
  const key = scopedKey(PREFERRED_NAME_KEY, address);
  if (!key) return;
  window.localStorage.setItem(key, normalized);
  window.dispatchEvent(new Event("workchain:wns-updated"));
}

export function clearPreferredWnsLabel(address?: string | null): void {
  if (typeof window === "undefined") return;
  const key = scopedKey(PREFERRED_NAME_KEY, address);
  if (key) window.localStorage.removeItem(key);
  window.dispatchEvent(new Event("workchain:wns-updated"));
}

/** Persist a registered label against the owning wallet so it is visible on any device. */
export async function recordWnsName(address: string, label: string): Promise<void> {
  const cleanLabel = normalizeLabel(label);
  if (validateLabel(cleanLabel)) return;
  try {
    await (supabase.from("wns_names") as any).upsert(
      { label: cleanLabel, owner_address: address.toLowerCase() },
      { onConflict: "label" },
    );
  } catch (e) {
    console.error("Failed to record WNS name:", e);
  }
}

/** True when the wallet currently owns the label on-chain and the registration has not expired. */
export async function ownsWnsLabel(address: string, label: string): Promise<boolean> {
  const cleanLabel = normalizeLabel(label);
  if (!cleanLabel || validateLabel(cleanLabel)) return false;
  try {
    const rec = await lookupName(cleanLabel);
    const nowSec = Math.floor(Date.now() / 1000);
    return rec.taken && rec.owner.toLowerCase() === address.toLowerCase() && rec.expiresAt > nowSec;
  } catch {
    return false;
  }
}

/** Remove a stale identity from a profile when the wallet no longer owns the name. */
export async function clearWnsProfileIdentity(address: string): Promise<void> {
  const addr = address.toLowerCase();
  try {
    const { data } = await supabase.from("profiles").select("display_name, wns_domain").eq("address", addr).maybeSingle();
    if (data?.wns_domain) {
      const patch: Record<string, unknown> = { wns_domain: null };
      if (data.display_name === data.wns_domain) patch.display_name = null;
      await supabase.from("profiles").update(patch as any).eq("address", addr);
    }
    await (supabase.from("wns_names") as any).delete().eq("owner_address", addr);
  } catch (e) {
    console.error("Failed to clear WNS profile identity:", e);
  }
  clearPreferredWnsLabel(addr);
}

/**
 * Authoritatively double-checks WNS ownership directly on the blockchain (Workchain L2 registry)
 * and synchronizes the Supabase database and local state:
 * - Queries the L2 smart contract for every candidate label
 * - Strips any expired/transferred names from `wns_names` and `profiles` in Supabase
 * - Saves valid on-chain names to `wns_names` and updates `profiles.wns_domain`
 * - Returns the verified active domain and the list of verified labels
 */
export async function verifyAndSyncWnsProfile(address: string): Promise<{
  verifiedDomain: string | null;
  ownedLabels: string[];
}> {
  if (!address) return { verifiedDomain: null, ownedLabels: [] };
  const addr = address.toLowerCase();

  // 1. Gather all candidate labels for this address
  const candidateLabels = new Set<string>(getSavedWnsLabels(addr));
  try {
    const { data: rows } = await (supabase.from("wns_names") as any)
      .select("label")
      .eq("owner_address", addr);
    for (const r of (rows ?? []) as { label: string }[]) {
      const clean = normalizeLabel(r.label);
      if (clean && !validateLabel(clean)) candidateLabels.add(clean);
    }
  } catch (e) {
    console.error("Failed to query wns_names for candidates:", e);
  }

  try {
    const { data: prof } = await supabase
      .from("profiles")
      .select("display_name, wns_domain")
      .eq("address", addr)
      .maybeSingle();
    if (prof?.wns_domain) {
      const clean = normalizeLabel(prof.wns_domain);
      if (clean && !validateLabel(clean)) candidateLabels.add(clean);
    }
  } catch {
    /* ignore */
  }

  const preferred = getPreferredWnsLabel(addr);
  if (preferred && !validateLabel(preferred)) {
    candidateLabels.add(preferred);
  }

  // 2. Authoritative check on the blockchain for each candidate
  const verifiedLabels: string[] = [];
  const staleLabels: string[] = [];

  for (const label of candidateLabels) {
    const isOwned = await ownsWnsLabel(addr, label);
    if (isOwned) {
      verifiedLabels.push(label);
      await recordWnsName(addr, label);
    } else {
      staleLabels.push(label);
    }
  }

  // 3. Purge stale names from wns_names table in DB
  if (staleLabels.length > 0) {
    for (const stale of staleLabels) {
      try {
        await (supabase.from("wns_names") as any)
          .delete()
          .eq("owner_address", addr)
          .eq("label", stale);
      } catch (e) {
        console.error(`Failed to clean stale label ${stale}:`, e);
      }
    }
  }

  // 4. Determine preferred label among verified on-chain names
  let activeLabel: string | null = null;
  if (preferred && verifiedLabels.includes(preferred)) {
    activeLabel = preferred;
  } else if (verifiedLabels.length > 0) {
    activeLabel = verifiedLabels[0];
    setPreferredWnsLabel(activeLabel, addr);
  } else {
    clearPreferredWnsLabel(addr);
  }

  // 5. Update profiles table in Supabase to match the blockchain truth
  try {
    if (activeLabel) {
      const domain = fullName(activeLabel);
      await supabase.from("profiles").upsert(
        { address: addr, display_name: domain, wns_domain: domain } as any,
        { onConflict: "address" }
      );
    } else {
      // Wallet owns no valid on-chain domain; ensure DB has wns_domain: null
      const { data: prof } = await supabase
        .from("profiles")
        .select("display_name, wns_domain")
        .eq("address", addr)
        .maybeSingle();
      if (prof?.wns_domain) {
        const patch: Record<string, unknown> = { wns_domain: null };
        if (prof.display_name === prof.wns_domain) {
          patch.display_name = null;
        }
        await supabase.from("profiles").update(patch as any).eq("address", addr);
      }
    }
  } catch (e) {
    console.error("Failed to sync profile WNS in DB:", e);
  }

  // 6. Update browser local storage with verified list
  if (typeof window !== "undefined") {
    const key = scopedKey(SAVED_NAMES_KEY, addr);
    if (key) {
      window.localStorage.setItem(key, JSON.stringify(verifiedLabels));
    }
    window.dispatchEvent(new Event("workchain:wns-updated"));
  }

  return {
    verifiedDomain: activeLabel ? fullName(activeLabel) : null,
    ownedLabels: verifiedLabels,
  };
}

/** All labels verified for a wallet: always double-checks on-chain and cleans/updates DB. */
export async function listWnsLabelsForAddress(address: string): Promise<string[]> {
  const result = await verifyAndSyncWnsProfile(address);
  return result.ownedLabels;
}

export async function syncWnsProfileIdentity(address: string, label: string): Promise<void> {
  const cleanLabel = normalizeLabel(label);
  if (validateLabel(cleanLabel)) return;
  const domain = fullName(cleanLabel);
  const addr = address.toLowerCase();
  // Never attach a .work identity to a wallet that does not own it on-chain.
  if (!(await ownsWnsLabel(addr, cleanLabel))) {
    console.warn(`WNS: ${domain} is not owned by ${addr} on-chain; identity not synced.`);
    // If DB has this stale domain, clean it
    await clearWnsProfileIdentity(addr);
    return;
  }
  try {
    await supabase.from("profiles").upsert(
      { address: addr, display_name: domain, wns_domain: domain } as any,
      { onConflict: "address" }
    );
    await recordWnsName(addr, cleanLabel);
    setPreferredWnsLabel(cleanLabel, addr);
    window.dispatchEvent(new Event("workchain:wns-updated"));
  } catch (e) {
    console.error("Failed to sync WNS profile identity:", e);
  }
}
