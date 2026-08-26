/**
 * Pay-to-apply economics — WorkChain Protocol Rules.
 *
 * - The application bond is set by the client per job, bounded to
 *   admin-configured min/max USD-equivalent (default $0.01–$5.00) and converted
 *   to WORK at the live oracle price (default $0.002).
 * - No tokens are burned.
 * - The bond is split 30% to Protocol Treasury / 70% redistributed to WORK stakers.
 * - Staking does not waive the bond upfront. The 2,000 WORK tier is a
 *   "WORK Refund": the staker's 30% treasury share is credited back as a rebate,
 *   rewarding long-term holders while preserving authentic commitment signals.
 */

import { supabase } from "@/integrations/supabase/client";
import {
  BOND_USD_MAX as DEFAULT_BOND_MAX,
  BOND_USD_MIN as DEFAULT_BOND_MIN,
  BOND_BURN_SHARE,
  BOND_TREASURY_SHARE,
  BOND_STAKER_SHARE,
  PLANNING_PRICE as DEFAULT_PLANNING_PRICE,
} from "@/lib/chain-parameters";

export const BOND_MIN_KEY = "workchain.bond_usd_min";
export const BOND_MAX_KEY = "workchain.bond_usd_max";
export const WORK_PRICE_KEY = "workchain.work_price_usd";

export interface BondProtocolSettings {
  minBondUsd: number;
  maxBondUsd: number;
  workPriceUsd: number;
}

/** Get dynamic admin-configured bond bounds and live WORK price */
export async function getAdminBondBounds(): Promise<BondProtocolSettings> {
  let minBondUsd = DEFAULT_BOND_MIN;
  let maxBondUsd = DEFAULT_BOND_MAX;
  let workPriceUsd = DEFAULT_PLANNING_PRICE;

  if (typeof window !== "undefined") {
    const cachedMin = window.localStorage.getItem(BOND_MIN_KEY);
    const cachedMax = window.localStorage.getItem(BOND_MAX_KEY);
    const cachedPrice = window.localStorage.getItem(WORK_PRICE_KEY);
    if (cachedMin && !isNaN(Number(cachedMin))) minBondUsd = Number(cachedMin);
    if (cachedMax && !isNaN(Number(cachedMax))) maxBondUsd = Number(cachedMax);
    if (cachedPrice && !isNaN(Number(cachedPrice))) workPriceUsd = Number(cachedPrice);
  }

  try {
    const { data } = await (supabase as any)
      .from("platform_staking_settings")
      .select("key, value")
      .in("key", ["bond_usd_min", "bond_usd_max", "work_price_usd"]);

    if (data && data.length > 0) {
      data.forEach((row: { key: string; value: number }) => {
        if (row.key === "bond_usd_min") minBondUsd = Number(row.value);
        if (row.key === "bond_usd_max") maxBondUsd = Number(row.value);
        if (row.key === "work_price_usd") workPriceUsd = Number(row.value);
      });
    }
  } catch {}

  return { minBondUsd, maxBondUsd, workPriceUsd };
}

/** Save dynamic admin-configured bond bounds (Admin Only) */
export async function updateAdminBondBounds(settings: Partial<BondProtocolSettings>): Promise<void> {
  if (typeof window !== "undefined") {
    if (settings.minBondUsd !== undefined) window.localStorage.setItem(BOND_MIN_KEY, String(settings.minBondUsd));
    if (settings.maxBondUsd !== undefined) window.localStorage.setItem(BOND_MAX_KEY, String(settings.maxBondUsd));
    if (settings.workPriceUsd !== undefined) window.localStorage.setItem(WORK_PRICE_KEY, String(settings.workPriceUsd));
  }

  const updates = [
    settings.minBondUsd !== undefined ? { key: "bond_usd_min", value: settings.minBondUsd } : null,
    settings.maxBondUsd !== undefined ? { key: "bond_usd_max", value: settings.maxBondUsd } : null,
    settings.workPriceUsd !== undefined ? { key: "work_price_usd", value: settings.workPriceUsd } : null,
  ].filter(Boolean);

  for (const item of updates) {
    if (item) {
      await (supabase as any).from("platform_staking_settings").upsert({
        key: item.key,
        value: item.value,
        updated_at: new Date().toISOString(),
      });
    }
  }

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("workchain:admin-refresh"));
    window.dispatchEvent(new Event("workchain:bond-bounds-updated"));
  }
}

/** Target USD cost of one metered transaction. */
export const TARGET_ACTION_GAS_USD = 0.001;

/** Default bond a client gets when they don't set one. */
export const DEFAULT_BOND_USD = 0.5;

/** §7.9 — free-mode listings pay a flat WORK fee per job posted. */
export const POSTING_FEE_USD = 1;
export const POSTING_FEE_WORK = POSTING_FEE_USD / DEFAULT_PLANNING_PRICE;

/** Estimated gas for one action, expressed in WORK at the planning price. */
export const ESTIMATED_GAS_WORK = TARGET_ACTION_GAS_USD / DEFAULT_PLANNING_PRICE;

/** Staking tier that credits back the staker share of the treasury portion. */
export const WORK_REFUND_STAKE = 2000;
export const VERIFIED_STAKE = 1000;
export const PREMIUM_STAKE = 3000;

export type ApplyTier = "free" | "verified" | "refund" | "premium";

export type ApplyCost = {
  tier: ApplyTier;
  label: string;
  bondUsd: number;
  workPriceUsd: number;
  fee: number;
  treasury: number;
  toStakers: number;
  burned: number;
  rebate: number;
  netCost: number;
  gas: number;
  total: number;
  refundable: false;
  hasRefundTier: boolean;
  note: string;
};

export function clampBondUsd(value: number, minUsd = DEFAULT_BOND_MIN, maxUsd = DEFAULT_BOND_MAX): number {
  if (!Number.isFinite(value)) return DEFAULT_BOND_USD;
  return Math.min(Math.max(value, minUsd), maxUsd);
}

export function bondUsdToWork(bondUsd: number, workPriceUsd = DEFAULT_PLANNING_PRICE): number {
  const safePrice = workPriceUsd > 0 ? workPriceUsd : DEFAULT_PLANNING_PRICE;
  return clampBondUsd(bondUsd) / safePrice;
}

export function computeApplyCost(input: {
  bondUsd?: number;
  isPremium?: boolean;
  staked?: number;
  workPriceUsd?: number;
  minBondUsd?: number;
  maxBondUsd?: number;
}): ApplyCost {
  const staked = Number(input.staked ?? 0);
  const minUsd = input.minBondUsd ?? DEFAULT_BOND_MIN;
  const maxUsd = input.maxBondUsd ?? DEFAULT_BOND_MAX;
  const workPriceUsd = (input.workPriceUsd && input.workPriceUsd > 0) ? input.workPriceUsd : DEFAULT_PLANNING_PRICE;

  const bondUsd = clampBondUsd(Number(input.bondUsd ?? DEFAULT_BOND_USD), minUsd, maxUsd);
  const fee = bondUsd / workPriceUsd;
  const treasury = fee * BOND_TREASURY_SHARE; // 30% to Treasury
  const toStakers = fee * BOND_STAKER_SHARE;  // 70% to Stakers
  const burned = 0;                           // 0% Burn
  const gas = TARGET_ACTION_GAS_USD / workPriceUsd;

  const hasRefundTier = staked >= WORK_REFUND_STAKE || Boolean(input.isPremium);
  const rebate = hasRefundTier ? treasury : 0; // 30% rebate to Tier 2 stakers
  const netCost = fee - rebate;

  const base = {
    bondUsd,
    workPriceUsd,
    fee,
    treasury,
    toStakers,
    burned,
    rebate,
    netCost,
    gas,
    total: fee + gas,
    refundable: false as const,
    hasRefundTier,
  };

  if (input.isPremium || staked >= PREMIUM_STAKE) {
    return {
      ...base,
      tier: "premium",
      label: input.isPremium ? "Premium account" : "Premium staker (3,000+ WORK)",
      note: "Bond applies in full upfront. As a 2,000+ WORK staker, your 30% treasury share is rebated back upon confirmation. Net cost: 70% to community stakers.",
    };
  }

  if (staked >= WORK_REFUND_STAKE) {
    return {
      ...base,
      tier: "refund",
      label: "WORK Refund staker (2,000+ WORK)",
      note: "Full bond is charged upfront for authentic commitment. As a Tier 2 staker, your 30% treasury share is rebated back upon confirmation.",
    };
  }

  if (staked >= VERIFIED_STAKE) {
    return {
      ...base,
      tier: "verified",
      label: "Verified staker (1,000+ WORK)",
      note: "30% of your bond is allocated to Protocol Treasury, 70% is distributed to WORK stakers. Stake 2,000 WORK to unlock the 30% rebate.",
    };
  }

  return {
    ...base,
    tier: "free",
    label: "Standard account",
    note: "Non-refundable commitment bond: 30% to Protocol Treasury, 70% paid directly to community WORK stakers as real yield.",
  };
}

export { DEFAULT_BOND_MIN as BOND_USD_MIN, DEFAULT_BOND_MAX as BOND_USD_MAX, BOND_BURN_SHARE, BOND_TREASURY_SHARE, BOND_STAKER_SHARE };
