import { supabase } from "@/integrations/supabase/client";
import { l2Client } from "./l2-chain";
import { formatEther, getAddress, isAddress } from "viem";

export interface StakingPerksSettings {
  stake_apply_jobs_threshold: number;
  stake_kyc_threshold: number;
  stake_pro_threshold: number;
  stake_chainhub_threshold: number;
}

export const DEFAULT_STAKING_PERKS: StakingPerksSettings = {
  stake_apply_jobs_threshold: 50,
  stake_kyc_threshold: 100,
  stake_pro_threshold: 3000,
  stake_chainhub_threshold: 25,
};

export interface AbstractStakingStatus {
  totalWorkHeld: number;
  hasDomain: boolean;
  hasKycStake: boolean;
  canApplyJobs: boolean;
  canAccessKyc: boolean;
  isKycDone: boolean;
  isPro: boolean;
  isFullyVerified: boolean;
  humanityLevel: number; // 0 to 3
  missingSteps: string[];
  perks: {
    canApplyJobs: boolean;
    canAccessKyc: boolean;
    isPro: boolean;
    canClaimChainhub: boolean;
    isFullyVerified: boolean;
  };
  thresholds: StakingPerksSettings;
}

/** Get current customizable staking perks thresholds from Supabase / cache */
export async function getStakingPerksSettings(): Promise<StakingPerksSettings> {
  try {
    const { data, error } = await (supabase as any).from("platform_staking_settings").select("*");
    if (error || !data || data.length === 0) {
      return DEFAULT_STAKING_PERKS;
    }
    const settings = { ...DEFAULT_STAKING_PERKS };
    data.forEach((row: { key: string; value: number }) => {
      if (row.key in settings) {
        (settings as any)[row.key] = Number(row.value);
      }
    });
    return settings;
  } catch {
    return DEFAULT_STAKING_PERKS;
  }
}

/** Update customizable staking perks thresholds in Supabase (Admin Only) */
export async function updateStakingPerksSettings(newSettings: Partial<StakingPerksSettings>): Promise<void> {
  const entries = Object.entries(newSettings);
  for (const [key, value] of entries) {
    if (value !== undefined) {
      await (supabase as any).from("platform_staking_settings").upsert({
        key,
        value: Number(value),
        updated_at: new Date().toISOString(),
      });
    }
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("workchain:staking-perks-updated"));
  }
}

/**
 * Unified Humanity & Abstract Staking Engine:
 * Validates all 3 sovereign requirements:
 * 1. .work domain ownership
 * 2. Abstract WORK staking (50 to apply, 100 for KYC, 3000 for Pro)
 * 3. KYC Attestation
 * 
 * Strict rule: Premium requires KYC first. Verified Badge requires all 3!
 */
export async function getUserAbstractStakingStatus(userAddress: string): Promise<AbstractStakingStatus> {
  if (!userAddress) {
    return {
      totalWorkHeld: 0,
      hasDomain: false,
      hasKycStake: false,
      canApplyJobs: false,
      canAccessKyc: false,
      isKycDone: false,
      isPro: false,
      isFullyVerified: false,
      humanityLevel: 0,
      missingSteps: ["Connect wallet", "Register .work domain", "Stake WORK tokens", "Complete KYC verification"],
      perks: { canApplyJobs: false, canAccessKyc: false, isPro: false, canClaimChainhub: false, isFullyVerified: false },
      thresholds: DEFAULT_STAKING_PERKS,
    };
  }

  const thresholds = await getStakingPerksSettings();

  // 1. Read live WORK balance on WorkChain L2
  let l2BalanceWork = 0;
  try {
    const formattedAddr = isAddress(userAddress) ? getAddress(userAddress) : userAddress;
    const balanceWei = await l2Client.getBalance({ address: formattedAddr as any });
    l2BalanceWork = Number(formatEther(balanceWei));
  } catch (err) {
    console.warn("Failed to fetch L2 balance for abstract staking:", err);
  }

  // 2. Read recorded profile + KYC status from Supabase
  let dbStakedWork = 0;
  let dbInAppWork = 0;
  let hasDomain = false;
  let isKycDone = false;
  
  try {
    const [profileRes, kycRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("display_name, work_staked, work_balance, wns_domain, kyc_verified_at, is_premium")
        .eq("address", userAddress.toLowerCase())
        .maybeSingle(),
      supabase
        .from("kyc_attestations")
        .select("status")
        .eq("address", userAddress.toLowerCase())
        .eq("status", "active")
        .maybeSingle(),
    ]);

    dbStakedWork = Number(profileRes.data?.work_staked || 0);
    dbInAppWork = Number((profileRes.data as any)?.work_balance || 0);
    hasDomain = Boolean(
      profileRes.data?.wns_domain || 
      profileRes.data?.display_name?.toLowerCase().endsWith(".work")
    );
    isKycDone = Boolean(
      (kycRes.data && kycRes.data.status === "active") ||
      profileRes.data?.kyc_verified_at
    );
  } catch (err) {
    console.warn("Failed to fetch profile/KYC records:", err);
  }

  // Abstract Staking: Total verified WORK holding on L2 (On-Chain + In-App Balance + Staked)
  const totalWorkHeld = Math.max(l2BalanceWork, dbStakedWork + dbInAppWork, l2BalanceWork + dbStakedWork);

  // Requirement checks:
  const canApplyJobs = totalWorkHeld >= thresholds.stake_apply_jobs_threshold;
  const hasKycStake = totalWorkHeld >= thresholds.stake_kyc_threshold;
  
  // Step 2 unlocks Step 3:
  const canAccessKyc = hasKycStake || totalWorkHeld >= 500;

  // Strict Rule: Premium Unlocks Automatically for users with Verified KYC + >= 3k WORK staked/held!
  const isPro = Boolean(totalWorkHeld >= thresholds.stake_pro_threshold && isKycDone);

  // Strict Rule: Verified Badge displayed ONLY IF ALL 3 Requirements are met:
  const isFullyVerified = Boolean(hasDomain && hasKycStake && isKycDone);

  // Humanity Score (0 - 3):
  let humanityLevel = 0;
  const missingSteps: string[] = [];

  if (hasDomain) {
    humanityLevel += 1;
  } else {
    missingSteps.push("Register a sovereign .work domain");
  }

  if (hasKycStake) {
    humanityLevel += 1;
  } else {
    missingSteps.push(`Hold/Stake at least ${thresholds.stake_kyc_threshold} WORK`);
  }

  if (isKycDone) {
    humanityLevel += 1;
  } else {
    missingSteps.push("Complete KYC identity attestation");
  }

  const perks = {
    canApplyJobs,
    canAccessKyc,
    isPro,
    canClaimChainhub: totalWorkHeld >= thresholds.stake_chainhub_threshold,
    isFullyVerified,
  };

  // Immediate Abstract Staking Asset Check:
  // Update is_premium in DB profile (turns off immediately if balance drops below threshold or KYC revoked)
  supabase
    .from("profiles")
    .update({ is_premium: isPro, updated_at: new Date().toISOString() })
    .eq("address", userAddress.toLowerCase())
    .then(() => {});

  return {
    totalWorkHeld,
    hasDomain,
    hasKycStake,
    canApplyJobs,
    canAccessKyc,
    isKycDone,
    isPro,
    isFullyVerified,
    humanityLevel,
    missingSteps,
    perks,
    thresholds,
  };
}

/** Verify if user has staked/held enough WORK for a specific perk */
export function checkUserStakingPerk(
  stakedAmount: number,
  requiredThreshold: number
): { unlocked: boolean; missingAmount: number } {
  const current = Number(stakedAmount || 0);
  const required = Number(requiredThreshold || 0);
  const unlocked = current >= required;
  const missingAmount = Math.max(0, required - current);
  return { unlocked, missingAmount };
}
