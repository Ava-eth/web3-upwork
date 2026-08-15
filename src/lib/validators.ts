import { supabase } from "@/integrations/supabase/client";

export const VALIDATOR_MIN_STAKE = 10_000;

export type ValidatorRow = {
  address: string;
  display_name: string | null;
  staked: number;
  reputation: number;
  badge_tier: string;
  eligible: boolean;
  votingPowerPct: number;
};

export async function getValidatorSet(): Promise<{ validators: ValidatorRow[]; totalStaked: number }> {
  const { data, error } = await supabase
    .from("profiles")
    .select("address, display_name, work_staked, reputation_score, badge_tier")
    .gt("work_staked", 0)
    .order("work_staked", { ascending: false })
    .limit(50);
  if (error) throw error;

  const rows = data ?? [];
  const totalStaked = rows.reduce((sum, r) => sum + Number(r.work_staked ?? 0), 0);

  const validators: ValidatorRow[] = rows.map((r) => {
    const staked = Number(r.work_staked ?? 0);
    return {
      address: r.address,
      display_name: r.display_name ?? null,
      staked,
      reputation: Number(r.reputation_score ?? 0),
      badge_tier: r.badge_tier ?? "none",
      eligible: staked >= VALIDATOR_MIN_STAKE,
      votingPowerPct: totalStaked > 0 ? (staked / totalStaked) * 100 : 0,
    };
  });

  return { validators, totalStaked };
}
