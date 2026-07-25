import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { StarRating, RatingBreakdown } from "@/components/star-rating";
import { TrustScoreBadge, ReputationLevelBadge } from "@/components/trust-score-badge";
import { getFreelancerTrustScore } from "@/lib/trust-score";
import {
  getReviewsForUser, calculateAverageRating, getRatingDistribution,
} from "@/lib/reviews";

export const Route = createFileRoute("/dashboard/reputation")({
  component: DashboardReputation,
});

function DashboardReputation() {
  const { address } = useAccount();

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

  const avg = calculateAverageRating(reviews);
  const dist = getRatingDistribution(reviews);

  return (
    <div>
      <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Reputation & reviews</h1>
      <p className="mt-1 text-sm text-muted-foreground">Your on-chain reputation, trust score and client feedback.</p>

      <div className="mt-8 grid md:grid-cols-3 gap-6">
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

        <div className="rounded-2xl border border-border bg-card p-6 md:col-span-1">
          <div className="text-xs font-bold uppercase text-muted-foreground mb-3">Distribution</div>
          <RatingBreakdown ratings={dist} totalReviews={reviews.length} />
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
              {r.would_work_again && <div className="mt-3 text-xs text-green-600 font-medium">✓ Would work with again</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
