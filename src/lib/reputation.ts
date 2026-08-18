import { supabase } from "@/integrations/supabase/client";

export type BadgeTier = "none" | "rising_talent" | "top_rated" | "top_rated_plus";

/**
 * §6.7 — bounded 0–1000 reputation score with fixed component caps:
 * Job Success 400 · Review 150 · Repeat Client 150 · Verification 100 ·
 * Stake 100 · Account Age 100, plus uncapped appeal / spam / abuse deductions
 * and a volume-based ConfidenceFactor.
 */
export type ReputationInputs = {
  jobs_completed: number;
  jobs_contracted: number;
  on_time_rate: number; // 0-1
  average_rating: number; // 0-5
  total_reviews: number;
  repeat_clients: number;
  distinct_clients: number;
  verified: boolean;
  kyc_verified: boolean;
  work_staked: number;
  account_age_days: number;
  appeals_lost: number;
  spam_flags: number;
  abuse_flags: number;
  abandonment_count: number;
};

export const REPUTATION_MAX = 1000;

export const REPUTATION_CAPS = {
  job_success: 400,
  review: 150,
  repeat_client: 150,
  verification: 100,
  stake: 100,
  age: 100,
} as const;

export type ReputationBreakdown = {
  job_success: number;
  review: number;
  repeat_client: number;
  verification: number;
  stake: number;
  age: number;
  deductions: number;
  confidence: number;
  score: number;
};

/** Volume ramp: a thin history cannot carry a full score. */
export function confidenceFactor(jobsCompleted: number, reviews: number): number {
  const volume = jobsCompleted + reviews * 0.5;
  return Math.min(1, 0.4 + volume / 20);
}

export function computeReputationBreakdown(inputs: Partial<ReputationInputs>): ReputationBreakdown {
  const {
    jobs_completed = 0,
    jobs_contracted = 0,
    on_time_rate = 0,
    average_rating = 0,
    total_reviews = 0,
    repeat_clients = 0,
    distinct_clients = 0,
    verified = false,
    kyc_verified = false,
    work_staked = 0,
    account_age_days = 0,
    appeals_lost = 0,
    spam_flags = 0,
    abuse_flags = 0,
    abandonment_count = 0,
  } = inputs;

  const contracted = Math.max(jobs_contracted, jobs_completed);
  const successRate = contracted > 0 ? jobs_completed / contracted : 0;
  const jobSuccess = Math.min(
    REPUTATION_CAPS.job_success,
    REPUTATION_CAPS.job_success * (successRate * 0.75 + Math.min(Math.max(on_time_rate, 0), 1) * 0.25),
  );

  const review =
    total_reviews > 0
      ? Math.min(REPUTATION_CAPS.review, (Math.min(average_rating, 5) / 5) * REPUTATION_CAPS.review)
      : 0;

  const repeatRate = distinct_clients > 0 ? repeat_clients / distinct_clients : 0;
  const repeatClient = Math.min(REPUTATION_CAPS.repeat_client, repeatRate * REPUTATION_CAPS.repeat_client);

  const verification = (verified ? 40 : 0) + (kyc_verified ? 60 : 0);

  // Full stake credit at the 3,000 WORK premium tier.
  const stake = Math.min(REPUTATION_CAPS.stake, (work_staked / 3000) * REPUTATION_CAPS.stake);

  // Full age credit after two years.
  const age = Math.min(REPUTATION_CAPS.age, (account_age_days / 730) * REPUTATION_CAPS.age);

  const deductions =
    appeals_lost * 75 + abandonment_count * 100 + spam_flags * 25 + abuse_flags * 150;

  const confidence = confidenceFactor(jobs_completed, total_reviews);

  const gross = jobSuccess + review + repeatClient + verification + stake + age;
  const score = Math.max(0, Math.min(REPUTATION_MAX, Math.round(gross * confidence - deductions)));

  return {
    job_success: Math.round(jobSuccess),
    review: Math.round(review),
    repeat_client: Math.round(repeatClient),
    verification: Math.round(verification),
    stake: Math.round(stake),
    age: Math.round(age),
    deductions: Math.round(deductions),
    confidence,
    score,
  };
}

export function computeReputationScore(inputs: Partial<ReputationInputs>): number {
  return computeReputationBreakdown(inputs).score;
}

const TIER_THRESHOLDS = {
  top_rated_plus: 850,
  top_rated: 650,
  rising_talent: 400,
};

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
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_premium, kyc_verified_at, work_staked, created_at, reputation_score")
    .eq("address", address)
    .maybeSingle();

  const { data: freelancerScores } = await supabase
    .from("freelancer_trust_scores")
    .select(
      "jobs_completed, completion_rate, on_time_delivery_rate, average_rating, total_reviews, contract_abandonment_count, appeals_filed, appeals_won, appeals_lost",
    )
    .eq("freelancer_address", address)
    .maybeSingle();

  const { data: verification } = await supabase
    .from("verifications")
    .select("verified")
    .eq("user_address", address)
    .eq("verified", true)
    .maybeSingle();

  const { data: clientJobs } = await supabase
    .from("jobs")
    .select("client_address")
    .eq("assigned_freelancer", address);

  const clients = (clientJobs ?? []).map((j) => (j.client_address ?? "").toLowerCase());
  const distinctClients = new Set(clients).size;
  const repeatClients = clients.length - distinctClients;

  const completed = freelancerScores?.jobs_completed ?? 0;
  const completionRate = Number(freelancerScores?.completion_rate ?? 0);
  const contracted = completionRate > 0 ? Math.round(completed / Math.min(completionRate, 1)) : completed;

  const createdAt = profile?.created_at ? new Date(profile.created_at).getTime() : Date.now();
  const ageDays = Math.max(0, (Date.now() - createdAt) / 86_400_000);

  const breakdown = computeReputationBreakdown({
    jobs_completed: completed,
    jobs_contracted: contracted,
    on_time_rate: Number(freelancerScores?.on_time_delivery_rate ?? 0),
    average_rating: Number(freelancerScores?.average_rating ?? 0),
    total_reviews: freelancerScores?.total_reviews ?? 0,
    repeat_clients: repeatClients,
    distinct_clients: distinctClients,
    verified: !!verification?.verified,
    kyc_verified: !!profile?.kyc_verified_at,
    work_staked: Number(profile?.work_staked ?? 0),
    account_age_days: ageDays,
    appeals_lost: freelancerScores?.appeals_lost ?? 0,
    abandonment_count: freelancerScores?.contract_abandonment_count ?? 0,
  });

  const score = breakdown.score;
  const tier = badgeTierFromScore(score);

  await supabase.from("reputation_history").insert({
    address,
    score,
    previous_score: Number(profile?.reputation_score ?? 0),
    reason: "Automated recalculation",
    source_type: "recalculation",
  });

  await supabase
    .from("profiles")
    .update({ reputation_score: score, badge_tier: tier })
    .eq("address", address);

  return { score, tier, breakdown };
}
