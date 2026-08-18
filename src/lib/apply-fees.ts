/**
 * Pay-to-apply economics — WorkChain master document §7.2, §7.8, §7.9, §2.2.
 *
 * - The application bond is set by the client per job, bounded to
 *   $0.01–$5.00 USD-equivalent and converted to WORK at the planning price.
 * - The bond is NEVER refundable. It is split 50% burned / 50% redistributed
 *   to stakers.
 * - Staking does not discount or waive the bond. The 2,000 WORK tier is a
 *   "WORK Refund": the staker's pro-rata share of the burned half is credited
 *   back to them from the redistribution pool.
 * - Gas is natively metered on WorkChain. What we show is an estimate targeted
 *   at a stable USD cost per action, not an app-level surcharge.
 */

import {
  BOND_USD_MAX,
  BOND_USD_MIN,
  BOND_BURN_SHARE,
  BOND_STAKER_SHARE,
  PLANNING_PRICE,
} from "@/lib/chain-parameters";

/** Target USD cost of one metered transaction. */
export const TARGET_ACTION_GAS_USD = 0.001;

/** Estimated gas for one action, expressed in WORK at the planning price. */
export const ESTIMATED_GAS_WORK = TARGET_ACTION_GAS_USD / PLANNING_PRICE;

/** Default bond a client gets when they don't set one. */
export const DEFAULT_BOND_USD = 0.5;

/** §7.9 — free-mode listings pay a flat WORK fee per job posted. */
export const POSTING_FEE_USD = 1;
export const POSTING_FEE_WORK = POSTING_FEE_USD / PLANNING_PRICE;

/** Staking tier that credits back the staker share of the burned half. */
export const WORK_REFUND_STAKE = 2000;
export const VERIFIED_STAKE = 1000;
export const PREMIUM_STAKE = 3000;

export type ApplyTier = "free" | "verified" | "refund" | "premium";

export type ApplyCost = {
  tier: ApplyTier;
  label: string;
  /** Bond in USD equivalent, as set by the client on the job. */
  bondUsd: number;
  /** Bond in WORK at the planning price. Always charged in full. */
  fee: number;
  /** Half of the bond that is burned. */
  burned: number;
  /** Half of the bond redistributed to stakers. */
  toStakers: number;
  /** WORK Refund credit — staker's share of the burned half, 2,000+ only. */
  rebate: number;
  /** Estimated metered gas, in WORK. */
  gas: number;
  /** Bond + estimated gas. */
  total: number;
  /** Always false: bonds are non-refundable by protocol rule. */
  refundable: false;
  note: string;
};

export function clampBondUsd(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BOND_USD;
  return Math.min(Math.max(value, BOND_USD_MIN), BOND_USD_MAX);
}

export function bondUsdToWork(bondUsd: number): number {
  return clampBondUsd(bondUsd) / PLANNING_PRICE;
}

export function computeApplyCost(input: {
  bondUsd?: number;
  isPremium?: boolean;
  staked?: number;
}): ApplyCost {
  const staked = Number(input.staked ?? 0);
  const bondUsd = clampBondUsd(Number(input.bondUsd ?? DEFAULT_BOND_USD));
  const fee = bondUsdToWork(bondUsd);
  const burned = fee * BOND_BURN_SHARE;
  const toStakers = fee * BOND_STAKER_SHARE;
  const gas = ESTIMATED_GAS_WORK;

  const base = {
    bondUsd,
    fee,
    burned,
    toStakers,
    gas,
    total: fee + gas,
    refundable: false as const,
  };

  if (input.isPremium || staked >= PREMIUM_STAKE) {
    return {
      ...base,
      tier: "premium",
      label: input.isPremium ? "Premium account" : "Premium staker (3,000+ WORK)",
      rebate: burned,
      note: "Bond still applies in full — premium unlocks advanced matching and reduced settlement fees, not a bond waiver. Your staker share of the burned half is credited back.",
    };
  }

  if (staked >= WORK_REFUND_STAKE) {
    return {
      ...base,
      tier: "refund",
      label: "WORK Refund staker (2,000+ WORK)",
      rebate: burned,
      note: "The bond applies in full. Your pro-rata share of the burned half is credited back from the redistribution pool — a rebate, not a waiver.",
    };
  }

  if (staked >= VERIFIED_STAKE) {
    return {
      ...base,
      tier: "verified",
      label: "Verified staker (1,000+ WORK)",
      rebate: 0,
      note: "Verified badge and KYC fast-track. The bond is non-refundable — stake 2,000 WORK to unlock the WORK Refund rebate.",
    };
  }

  return {
    ...base,
    tier: "free",
    label: "Free account",
    rebate: 0,
    note: "Bonds are non-refundable by protocol rule. Stake 2,000 WORK to earn the WORK Refund rebate on the burned half.",
  };
}

export { BOND_USD_MIN, BOND_USD_MAX };
