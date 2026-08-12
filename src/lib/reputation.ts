import { supabase } from "@/integrations/supabase/client";

export type BadgeTier = "none" | "rising_talent" | "top_rated" | "top_rated_plus";

export type ReputationInputs = {
  jobs_completed: number;
  jobs_posted: number;
  on_time_rate: number; // 0-1
  average_rating: number; // 0-5
  chainhub_xp: number;
  tasks_completed: number;
  endorsements: number;
  appeals_filed: number;
  appeals_won: number;
  appeals_lost: number;
  verified: boolean;
  premium: boolean;
  response_time_hours: number;
  abandonment_count: number;
};

const TIER_THRESHOLDS = {
  top_rated_plus: 85,
  top_rated: 65,
  rising_talent: 40,
};

export function computeReputationScore(inputs: Partial<ReputationInputs>): number {
  const {
    jobs_completed = 0,
    jobs_posted = 0,
    on_time_rate = 0,
    average_rating = 0,
    chainhub_xp = 0,
    tasks_completed = 0,
    endorsements = 0,
    appeals_filed = 0,
    appeals_won = 0,
    appeals_lost = 0,
    verified = false,
    premium = false,
    response_time_hours = 72,
    abandonment_count = 0,
  } = inputs;

  // Base contribution score (0-40)
  const completedWeight = Math.min(jobs_completed * 4, 20);
  const postedWeight = Math.min(jobs_posted * 2, 10);
  const taskWeight = Math.min(tasks_completed * 1, 10);
  const contributionScore = Math.min(completedWeight + postedWeight + taskWeight, 40);

  // Quality score (0-25)
  const ratingScore = Math.min((average_rating / 5) * 20, 20);
  const onTimeScore = on_time_rate * 5;
  const qualityScore = Math.min(ratingScore + onTimeScore, 25);

  // Community score (0-20)
  const xpScore = Math.min(chainhub_xp / 50, 10);
  const endorsementScore = Math.min(endorsements * 2, 10);
  const communityScore = Math.min(xpScore + endorsementScore, 20);

  // Trust score (0-15)
  const totalAppeals = appeals_filed || 1;
  const appealWinRate = appeals_won / totalAppeals;
  const appealPenalty = appeals_lost * 2;
  const abandonmentPenalty = abandonment_count * 5;
  const verificationBonus = verified ? 5 : 0;
  const premiumBonus = premium ? 3 : 0;
  const responseBonus = response_time_hours < 24 ? 2 : 0;
  const trustScore = Math.max(
    0,
    Math.min(appealWinRate * 10 + verificationBonus + premiumBonus + responseBonus - appealPenalty - abandonmentPenalty, 15),
  );

  return Math.round(contributionScore + qualityScore + communityScore + trustScore);
}

export function badgeTierFromScore(score: number): BadgeTier {
  if (score >= TIER_THRESHOLDS.top_rated_plus) return "top_rated_plus";
  if (score >= TIER_THRESHOLDS.top_rated) return "top_rated";
  if (score >= TIER_THRESHOLDS.rising_talent) return "rising_talent";
  return "none";
}

export function tierLabel(tier: BadgeTier): string {
  switch (tier) {
    case "top_rated_plus":
      return "Top Rated Plus";
    case "top_rated":
      return "Top Rated";
    case "rising_talent":
      return "Rising Talent";
    default:
      return "Newcomer";
  }
}

export function tierColor(tier: BadgeTier): string {
  switch (tier) {
    case "top_rated_plus":
      return "bg-purple-500/10 text-purple-500 border-purple-500/20";
    case "top_rated":
      return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
    case "rising_talent":
      return "bg-amber-500/10 text-amber-500 border-amber-500/20";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

export async function recalculateReputation(address: string) {
  // Gather on-chain / platform signals
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_premium, kyc_verified_at")
    .eq("address", address)
    .single();

  const { data: rep } = await supabase
    .from("chainhub_reputation")
    .select("xp, tasks_completed, endorsements")
    .eq("address", address)
    .maybeSingle();

  const { data: freelancerScores } = await supabase
    .from("freelancer_trust_scores")
    .select("jobs_completed, completion_rate, on_time_delivery_rate, average_rating, total_reviews, response_time_hours, contract_abandonment_count, appeals_filed, appeals_won, appeals_lost")
    .eq("freelancer_address", address)
    .maybeSingle();

  const { data: clientJobs } = await supabase
    .from("jobs")
    .select("id", { count: "exact" })
    .eq("client_address", address);

  const score = computeReputationScore({
    jobs_completed: freelancerScores?.jobs_completed ?? 0,
    jobs_posted: clientJobs?.length ?? 0,
    on_time_rate: Number(freelancerScores?.on_time_delivery_rate ?? 0),
    average_rating: Number(freelancerScores?.average_rating ?? 0),
    chainhub_xp: rep?.xp ?? 0,
    tasks_completed: rep?.tasks_completed ?? 0,
    endorsements: rep?.endorsements ?? 0,
    appeals_filed: freelancerScores?.appeals_filed ?? 0,
    appeals_won: freelancerScores?.appeals_won ?? 0,
    appeals_lost: freelancerScores?.appeals_lost ?? 0,
    verified: !!profile?.kyc_verified_at,
    premium: !!profile?.is_premium,
    response_time_hours: Number(freelancerScores?.response_time_hours ?? 72),
    abandonment_count: freelancerScores?.contract_abandonment_count ?? 0,
  });

  const tier = badgeTierFromScore(score);

  const { data: current } = await supabase
    .from("profiles")
    .select("reputation_score")
    .eq("address", address)
    .single();

  await supabase.from("reputation_history").insert({
    address,
    score,
    previous_score: Number(current?.reputation_score ?? 0),
    reason: "Automated recalculation",
    source_type: "recalculation",
  });

  await supabase
    .from("profiles")
    .update({ reputation_score: score, badge_tier: tier })
    .eq("address", address);

  return { score, tier };
}
