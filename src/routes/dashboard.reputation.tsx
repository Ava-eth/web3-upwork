import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { RefreshCw, Shield, Award, BadgeCheck, TrendingUp, History, Check } from "lucide-react";
import { StarRating, RatingBreakdown } from "@/components/star-rating";
import { TrustScoreBadge, ReputationLevelBadge } from "@/components/trust-score-badge";
import { ReputationBadge } from "@/components/reputation-badge";
import { getFreelancerTrustScore } from "@/lib/trust-score";
import { getReviewsForUser, calculateAverageRating, getRatingDistribution } from "@/lib/reviews";
import { getProfile } from "@/lib/marketplace";
import { getReputation } from "@/lib/chainhub";
import {
  recalculateReputation,
  tierLabel,
  computeReputationBreakdown,
  REPUTATION_CAPS,
  REPUTATION_MAX,
  type BadgeTier,
} from "@/lib/reputation";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/reputation")({
  head: () => ({
    meta: [
      { title: "Reputation — WORK CHAIN" },
      { name: "description", content: "Your 0–1000 WorkChain reputation score and its breakdown." },
      { property: "og:title", content: "Reputation — WORK CHAIN" },
      { property: "og:description", content: "Your 0–1000 WorkChain reputation score and its breakdown." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardReputation,
});

function DashboardReputation() {
  const { address } = useAccount();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const { data: trust } = useQuery({
    queryKey: ["trust-score", address],
    queryFn: () => getFreelancerTrustScore(address!),
    enabled: !!address,
  });
  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", address],
    queryFn: () => getReviewsForUser(address!),
    enabled: !!address,
  });
  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });
  const { data: chainRep } = useQuery({
    queryKey: ["reputation", address],
    queryFn: () => getReputation(address!),
    enabled: !!address,
  });

  async function handleRecalc() {
    if (!address) return;
    setBusy(true);
    try {
      await recalculateReputation(address);
      queryClient.invalidateQueries({ queryKey: ["profile", address] });
      queryClient.invalidateQueries({ queryKey: ["trust-score", address] });
      queryClient.invalidateQueries({ queryKey: ["reputation", address] });
    } finally {
      setBusy(false);
    }
  }

  const avg = calculateAverageRating(reviews);
  const dist = getRatingDistribution(reviews);
  const tier = (profile?.badge_tier ?? "none") as BadgeTier;
  const score = profile?.reputation_score ?? 0;

  const breakdown = computeReputationBreakdown({
    jobs_completed: trust?.jobs_completed ?? 0,
    jobs_contracted: trust?.jobs_completed ?? 0,
    on_time_rate: Number(trust?.on_time_delivery_rate ?? 0),
    average_rating: avg,
    total_reviews: reviews.length,
    verified: !!profile?.kyc_verified_at,
    kyc_verified: !!profile?.kyc_verified_at,
    work_staked: Number(profile?.work_staked ?? 0),
    account_age_days: profile?.created_at
      ? Math.max(0, (Date.now() - new Date(profile.created_at).getTime()) / 86_400_000)
      : 0,
    appeals_lost: trust?.appeals_lost ?? 0,
    abandonment_count: trust?.contract_abandonment_count ?? 0,
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Reputation & reviews</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your on-chain reputation, trust score and client feedback.</p>
        </div>
        <button
          onClick={handleRecalc}
          disabled={busy || !address}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted transition disabled:opacity-50"
        >
          <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} />
          {busy ? "Recalculating..." : "Recalculate"}
        </button>
      </div>

      <div className="mt-8 grid md:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-border bg-card p-6 md:col-span-2">
          <div className="text-xs font-bold uppercase text-muted-foreground">WorkChain reputation</div>
          <div className="mt-3 flex items-center gap-3">
            <ReputationBadge tier={tier} score={score} showScore size="lg" />
            <span className="text-sm text-muted-foreground">{tierLabel(tier)}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-muted p-2.5">
              <div className="text-muted-foreground">KYC status</div>
              <div className="mt-1 font-semibold flex items-center gap-1">
                {profile?.kyc_verified_at ? (
                  <><Shield className="h-3.5 w-3.5 text-emerald-500" /> Verified</>
                ) : (
                  "Not verified"
                )}
              </div>
            </div>
            <div className="rounded-lg bg-muted p-2.5">
              <div className="text-muted-foreground">ChainHub XP</div>
              <div className="mt-1 font-semibold">{chainRep?.xp ?? 0} XP</div>
            </div>
            <div className="rounded-lg bg-muted p-2.5">
              <div className="text-muted-foreground">WORK staked</div>
              <div className="mt-1 font-semibold">{Number(profile?.work_staked ?? 0).toLocaleString()} WORK</div>
            </div>
            <div className="rounded-lg bg-muted p-2.5">
              <div className="text-muted-foreground">Premium</div>
              <div className="mt-1 font-semibold">{profile?.is_premium ? "Active" : "Inactive"}</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="text-xs font-bold uppercase text-muted-foreground">Trust score</div>
          <div className="mt-3 flex items-center gap-3">
            <TrustScoreBadge score={trust?.overall_score ?? 0} size="lg" />
            {trust && <ReputationLevelBadge level={trust.reputation_level} />}
          </div>
          <div className="mt-4 text-xs text-muted-foreground">
            {trust ? `${trust.jobs_completed} jobs · $${Number(trust.total_earned_usdc).toLocaleString()} earned` : "No jobs completed yet."}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="text-xs font-bold uppercase text-muted-foreground">Average rating</div>
          <div className="mt-3 flex items-baseline gap-2">
            <div className="text-4xl font-black tracking-tight">{avg.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground">/ 5</div>
          </div>
          <StarRating rating={avg} size="sm" className="mt-2" />
          <div className="mt-1 text-xs text-muted-foreground">{reviews.length} reviews</div>
        </div>
      </div>

      <div className="mt-6 grid md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h2 className="font-bold">Score breakdown</h2>
          </div>
          <div className="space-y-3 text-sm">
            <BreakdownBar label="Job success" value={breakdown.job_success} max={REPUTATION_CAPS.job_success} />
            <BreakdownBar label="Reviews" value={breakdown.review} max={REPUTATION_CAPS.review} />
            <BreakdownBar label="Repeat clients" value={breakdown.repeat_client} max={REPUTATION_CAPS.repeat_client} />
            <BreakdownBar label="Verification" value={breakdown.verification} max={REPUTATION_CAPS.verification} />
            <BreakdownBar label="Stake" value={breakdown.stake} max={REPUTATION_CAPS.stake} />
            <BreakdownBar label="Account age" value={breakdown.age} max={REPUTATION_CAPS.age} />
            <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
              <span>Confidence factor (volume)</span>
              <span className="font-semibold text-foreground">{(breakdown.confidence * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Deductions (appeals · abandonment · abuse)</span>
              <span className="font-semibold text-destructive">−{breakdown.deductions}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">Score</span>
              <span className="font-black">{breakdown.score} / {REPUTATION_MAX}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <History className="h-4 w-4 text-primary" />
            <h2 className="font-bold">Badge tiers</h2>
          </div>
          <div className="space-y-2 text-sm">
            <TierRow icon={<BadgeCheck className="h-4 w-4 text-foreground" />} label="Top Rated Plus" threshold="≥ 850" active={tier === "top_rated_plus"} />
            <TierRow icon={<Award className="h-4 w-4 text-emerald-500" />} label="Top Rated" threshold="≥ 650" active={tier === "top_rated"} />
            <TierRow icon={<BadgeCheck className="h-4 w-4 text-amber-500" />} label="Rising Talent" threshold="≥ 400" active={tier === "rising_talent"} />
            <TierRow icon={<Shield className="h-4 w-4 text-muted-foreground" />} label="Newcomer" threshold="< 400" active={tier === "none"} />
          </div>
        </div>
      </div>

      <div className="mt-8">
        <h2 className="font-bold text-xl">Recent reviews</h2>
        <div className="mt-4 space-y-4">
          {reviews.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No reviews yet. Complete a job to earn your first one.
            </div>
          )}
          {reviews.slice(0, 8).map((r) => (
            <div key={r.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <StarRating rating={r.rating} size="sm" />
                <div className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</div>
              </div>
              {r.title && <div className="mt-2 font-semibold text-sm">{r.title}</div>}
              <p className="mt-2 text-sm text-foreground/90 whitespace-pre-wrap">{r.comment}</p>
              {r.would_work_again && <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground"><Check className="h-3 w-3" />Would work with again</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BreakdownBar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min(Math.max((value / max) * 100, 0), 100);
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{Math.round(value)} / {max}</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function TierRow({ icon, label, threshold, active }: { icon: React.ReactNode; label: string; threshold: string; active: boolean }) {
  return (
    <div className={cn("flex items-center justify-between p-2.5 rounded-lg", active ? "bg-primary/10 border border-primary/20" : "bg-muted")}>
      <div className="flex items-center gap-2 font-medium">{icon}{label}</div>
      <div className="text-xs text-muted-foreground">{threshold} pts</div>
    </div>
  );
}
