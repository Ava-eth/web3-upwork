/**
 * Pay-to-apply economics.
 *
 * Every job application costs WORK. Free accounts pay the full bond, stakers
 * pay less (and get it back at higher tiers), pro / premium accounts and top
 * tier stakers pay gas only. Gas is always charged in WORK.
 */

export const APPLY_FEE_WORK = 5;
export const APPLY_GAS_WORK = 0.25;

export type ApplyTier = "free" | "staker" | "bonded" | "pro";

export type ApplyCost = {
  tier: ApplyTier;
  label: string;
  fee: number;
  gas: number;
  total: number;
  refundable: boolean;
  note: string;
};

export function computeApplyCost(input: { isPremium?: boolean; staked?: number }): ApplyCost {
  const staked = Number(input.staked ?? 0);
  const gas = APPLY_GAS_WORK;

  if (input.isPremium || staked >= 3000) {
    return {
      tier: "pro",
      label: input.isPremium ? "Pro account" : "Premium staker (3,000+ WORK)",
      fee: 0,
      gas,
      total: gas,
      refundable: false,
      note: "Application bond waived — you only pay network gas in WORK.",
    };
  }

  if (staked >= 2000) {
    return {
      tier: "bonded",
      label: "Bonded staker (2,000+ WORK)",
      fee: APPLY_FEE_WORK / 2,
      gas,
      total: APPLY_FEE_WORK / 2 + gas,
      refundable: true,
      note: "Half bond, fully refunded when the client responds to your proposal.",
    };
  }

  if (staked >= 1000) {
    return {
      tier: "staker",
      label: "Verified staker (1,000+ WORK)",
      fee: APPLY_FEE_WORK / 2,
      gas,
      total: APPLY_FEE_WORK / 2 + gas,
      refundable: false,
      note: "Staking discount applied to your application bond.",
    };
  }

  return {
    tier: "free",
    label: "Free account",
    fee: APPLY_FEE_WORK,
    gas,
    total: APPLY_FEE_WORK + gas,
    refundable: false,
    note: "Stake WORK or go Pro to reduce or remove this bond.",
  };
}
