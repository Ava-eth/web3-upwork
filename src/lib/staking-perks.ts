import { supabase } from "@/integrations/supabase/client";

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

/** Get current customizable staking perks thresholds from Supabase / cache */
export async function getStakingPerksSettings(): Promise<StakingPerksSettings> {
  try {
    const { data, error } = await supabase.from("platform_staking_settings").select("*");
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
      await supabase.from("platform_staking_settings").upsert({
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

/** Verify if user has staked enough WORK for a specific perk */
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
