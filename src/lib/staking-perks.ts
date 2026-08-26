import { supabase } from "@/integrations/supabase/client";
import { l2Client } from "./l2-chain";
import { formatEther, getAddress } from "viem";

export interface StakingPerksSettings {
  stake_apply_jobs_threshold: number;
  stake_kyc_threshold: number;
  stake_pro_threshold: number;
  stake_chainhub_threshold: number;
}

export const DEFAULT_STAKING_PERKS: StakingPerksSettings = {
  stake_apply_jobs_threshold: 50,
  stake_kyc_threshold: 100,
  stake_pro_threshold: 500,
  stake_chainhub_threshold: 25,
};

export interface AbstractStakingStatus {
  totalWorkHeld: number;
  perks: {
    canApplyJobs: boolean;
    canAccessKyc: boolean;
    isPro: boolean;
    canClaimChainhub: boolean;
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
 * Abstract Staking Engine:
 * Fetches user's live WorkChain L2 WORK holdings + DB profile stake,
 * and automatically unlocks all platform perks upon login!
 */
export async function getUserAbstractStakingStatus(userAddress: string): Promise<AbstractStakingStatus> {
  if (!userAddress) {
    return {
      totalWorkHeld: 0,
      perks: { canApplyJobs: false, canAccessKyc: false, isPro: false, canClaimChainhub: false },
      thresholds: DEFAULT_STAKING_PERKS,
    };
  }

  const thresholds = await getStakingPerksSettings();

  // 1. Read live WORK balance on WorkChain L2
  let l2BalanceWork = 0;
  try {
    const balanceWei = await l2Client.getBalance({ address: getAddress(userAddress) });
    l2BalanceWork = Number(formatEther(balanceWei));
  } catch (err) {
    console.warn("Failed to fetch L2 balance for abstract staking:", err);
  }

  // 2. Read recorded work_staked from profile DB
  let dbStakedWork = 0;
  try {
    const { data } = await supabase
      .from("profiles")
      .select("work_staked")
      .eq("address", userAddress.toLowerCase())
      .maybeSingle();
    dbStakedWork = Number(data?.work_staked || 0);
  } catch (err) {
    console.warn("Failed to fetch profile for abstract staking:", err);
  }

  // Abstract Staking: Total WORK held/committed by user
  const totalWorkHeld = Math.max(l2BalanceWork, dbStakedWork);

  const perks = {
    canApplyJobs: totalWorkHeld >= thresholds.stake_apply_jobs_threshold,
    canAccessKyc: totalWorkHeld >= thresholds.stake_kyc_threshold,
    isPro: totalWorkHeld >= thresholds.stake_pro_threshold,
    canClaimChainhub: totalWorkHeld >= thresholds.stake_chainhub_threshold,
  };

  // Immediate Abstract Staking Asset Check:
  // If user on-chain balance + stake meets threshold, grant Pro; if balance drops below, revoke Pro immediately!
  supabase
    .from("profiles")
    .update({ is_premium: perks.isPro, updated_at: new Date().toISOString() })
    .eq("address", userAddress.toLowerCase())
    .then(() => {});

  return {
    totalWorkHeld,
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
