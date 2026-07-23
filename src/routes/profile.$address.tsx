import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAccount } from "wagmi";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { StarRating, RatingBreakdown } from "@/components/star-rating";
import { TrustScoreBadge, ReputationLevelBadge, VerificationBadge } from "@/components/trust-score-badge";
import {
  getProfile,
  listJobsForClient,
  listProposalsForFreelancer,
  normalizeAddress,
  shortAddress,
  upsertProfile,
} from "@/lib/marketplace";
import { getFreelancerTrustScore, formatResponseTime } from "@/lib/trust-score";
import { getReviewsForUser, calculateAverageRating, getRatingDistribution } from "@/lib/reviews";
import { getPortfolioItems } from "@/lib/portfolio";
import { getVerificationSummary } from "@/lib/verifications";

export const Route = createFileRoute("/profile/$address")({
  component: ProfilePage,
});

function ProfilePage() {
  const { address: routeAddress } = Route.useParams();
  const { address: connected } = useAccount();
  const qc = useQueryClient();

  const isOwner =
    !!connected && normalizeAddress(connected) === normalizeAddress(routeAddress);

  // Existing queries
  const { data: profile } = useQuery({
    queryKey: ["profile", routeAddress],
    queryFn: () => getProfile(routeAddress),
  });
  const { data: postedJobs = [] } = useQuery({
    queryKey: ["client-jobs", routeAddress],
    queryFn: () => listJobsForClient(routeAddress),
  });
  const { data: proposals = [] } = useQuery({
    queryKey: ["freelancer-proposals", routeAddress],
    queryFn: () => listProposalsForFreelancer(routeAddress),
  });

  // New queries for enhanced profile
  const { data: trustScore } = useQuery({
    queryKey: ["trust-score", routeAddress],
    queryFn: () => getFreelancerTrustScore(routeAddress),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", routeAddress],
    queryFn: () => getReviewsForUser(routeAddress),
  });

  const { data: portfolio = [] } = useQuery({
    queryKey: ["portfolio", routeAddress],
    queryFn: () => getPortfolioItems(routeAddress),
  });

  const { data: verifications = {} } = useQuery({
    queryKey: ["verifications", routeAddress],
    queryFn: () => getVerificationSummary(routeAddress),
  });

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");
  const [role, setRole] = useState("freelancer");

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? "");
      setBio(profile.bio ?? "");
      setSkills(profile.skills.join(", "));
      setRole(profile.role);
    }
  }, [profile]);

  const save = useMutation({
    mutationFn: upsertProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile", routeAddress] });
      setEditing(false);
    },
  });

  const onSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!connected) return;
    save.mutate({
      address: connected,
      display_name: displayName.trim().slice(0, 80),
      bio: bio.trim().slice(0, 1000),
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20),
      role,
    });
  };

  const averageRating = calculateAverageRating(reviews);
  const ratingDistribution = getRatingDistribution(reviews);

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
        {/* Header Section */}
        <div className="rounded-2xl border border-border bg-card p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="text-xs font-bold uppercase text-muted-foreground">
                  {profile?.role ?? "Freelancer"}
                </div>
                {trustScore && (
                  <ReputationLevelBadge level={trustScore.reputation_level} />
                )}
              </div>
              
              <h1 className="mt-2 font-display font-black text-3xl md:text-4xl tracking-tight">
                {profile?.display_name || shortAddress(routeAddress)}
              </h1>
              
              <div className="mt-2 font-mono text-sm text-muted-foreground break-all">
                {routeAddress}
              </div>

              {/* Trust Score & Stats */}
              {trustScore && (
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <TrustScoreBadge score={trustScore.overall_score} size="lg" />
                  <div className="text-sm text-muted-foreground">
                    {trustScore.jobs_completed} jobs completed • ${Number(trustScore.total_earned_usdc).toLocaleString()} earned
                  </div>
                  {reviews.length > 0 && (
                    <>
                      <span className="text-muted-foreground">•</span>
                      <StarRating rating={averageRating} showLabel size="sm" />
                      <span className="text-sm text-muted-foreground">
                        ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Verifications */}
              <div className="mt-4 flex flex-wrap gap-2">
                {verifications.github && <VerificationBadge type="github" verified size="sm" />}
                {verifications.ens && <VerificationBadge type="ens" verified size="sm" />}
                {verifications.email && <VerificationBadge type="email" verified size="sm" />}
                {verifications.kyc && <VerificationBadge type="kyc" verified size="sm" />}
                {verifications.developer && <VerificationBadge type="developer" verified size="sm" />}
              </div>
            </div>

            {isOwner && !editing && (
              <button
                onClick={() => setEditing(true)}
                className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted transition"
              >
                {profile ? "Edit profile" : "Create profile"}
              </button>
            )}
          </div>

          {!editing && profile?.bio && (
            <p className="mt-6 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
              {profile.bio}
            </p>
          )}
          
          {!editing && profile && profile.skills.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <span key={s} className="text-xs rounded-full bg-muted px-3 py-1.5 font-medium">
                  {s}
                </span>
              ))}
            </div>
          )}

          {editing && isOwner && (
            <form onSubmit={onSave} className="mt-6 space-y-4">
              <div>
                <label className="text-sm font-semibold">Display name</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={80}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={5}
                  maxLength={1000}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold">Skills (comma separated)</label>
                  <input
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    placeholder="Solidity, React, Design"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold">Primary role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  >
                    <option value="freelancer">Freelancer</option>
                    <option value="client">Client</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={save.isPending}
                  className="rounded-md bg-foreground text-background px-6 py-2.5 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
                >
                  {save.isPending ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-md border border-border px-6 py-2.5 text-sm font-bold hover:bg-muted transition"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Portfolio Section */}
        {portfolio.length > 0 && (
          <div className="mt-10">
            <h2 className="font-bold text-2xl mb-6">Portfolio</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {portfolio.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-border bg-card overflow-hidden hover:border-primary/60 transition"
                >
                  {item.thumbnail_url && (
                    <img
                      src={item.thumbnail_url}
                      alt={item.title}
                      className="w-full h-48 object-cover"
                    />
                  )}
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-sm">{item.title}</h3>
                      {item.is_verified && (
                        <span className="text-xs text-green-600">✓ Verified</span>
                      )}
                    </div>
                    {item.description && (
                      <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    {item.skills_used.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {item.skills_used.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="text-xs rounded-full bg-muted px-2 py-0.5"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 flex gap-2">
                      {item.live_url && (
                        <a
                          href={item.live_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          Live Demo
                        </a>
                      )}
                      {item.github_url && (
                        <a
                          href={item.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline"
                        >
                          GitHub
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews Section */}
        {reviews.length > 0 && (
          <div className="mt-10">
            <h2 className="font-bold text-2xl mb-6">Reviews</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {/* Rating Summary */}
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="text-center">
                  <div className="text-5xl font-black">{averageRating.toFixed(1)}</div>
                  <StarRating rating={averageRating} size="lg" className="justify-center mt-2" />
                  <div className="text-sm text-muted-foreground mt-1">
                    Based on {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                  </div>
                </div>
                <div className="mt-6">
                  <RatingBreakdown ratings={ratingDistribution} totalReviews={reviews.length} />
                </div>
              </div>

              {/* Recent Reviews */}
              <div className="md:col-span-2 space-y-4">
                {reviews.slice(0, 5).map((review) => (
                  <div key={review.id} className="rounded-xl border border-border bg-card p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <StarRating rating={review.rating} size="sm" />
                        {review.title && (
                          <h3 className="mt-2 font-semibold text-sm">{review.title}</h3>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(review.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-foreground/90">{review.comment}</p>
                    {review.would_work_again && (
                      <div className="mt-3 text-xs text-green-600 font-medium">
                        ✓ Would work with again
                      </div>
                    )}
                    {review.response && (
                      <div className="mt-4 pl-4 border-l-2 border-primary/30">
                        <div className="text-xs font-semibold text-muted-foreground mb-1">
                          Response:
                        </div>
                        <p className="text-sm text-foreground/80">{review.response}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Jobs & Proposals Grid */}
        <div className="mt-10 grid md:grid-cols-2 gap-6">
          <div>
            <h2 className="font-bold text-xl">Jobs posted ({postedJobs.length})</h2>
            <div className="mt-4 space-y-3">
              {postedJobs.map((j) => (
                <Link
                  key={j.id}
                  to="/jobs/$jobId"
                  params={{ jobId: j.id }}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/60 transition"
                >
                  <div className="flex justify-between gap-3">
                    <div className="font-semibold text-sm">{j.title}</div>
                    <div className="text-xs font-bold">
                      {j.contract_type === "hourly"
                        ? `$${j.hourly_rate_min}-${j.hourly_rate_max}/hr`
                        : `$${Number(j.budget_usdc ?? 0).toLocaleString()}`}
                    </div>
                  </div>
                </Link>
              ))}
              {postedJobs.length === 0 && (
                <p className="text-sm text-muted-foreground">No jobs posted yet.</p>
              )}
            </div>
          </div>
          <div>
            <h2 className="font-bold text-xl">Proposals submitted ({proposals.length})</h2>
            <div className="mt-4 space-y-3">
              {proposals.map((p) => (
                <Link
                  key={p.id}
                  to="/jobs/$jobId"
                  params={{ jobId: p.job_id }}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/60 transition"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div className="text-sm text-muted-foreground">
                      ${Number(p.bid_usdc).toLocaleString()} bid
                    </div>
                    <div
                      className={`text-xs font-bold px-2 py-1 rounded ${
                        p.status === "accepted"
                          ? "bg-green-100 text-green-700"
                          : p.status === "rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {p.status}
                    </div>
                  </div>
                </Link>
              ))}
              {proposals.length === 0 && (
                <p className="text-sm text-muted-foreground">No proposals submitted yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}
                  params={{ jobId: p.job_id }}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/60 transition"
                >
                  <div className="flex justify-between gap-3">
                    <div className="text-sm text-muted-foreground line-clamp-1">{p.message}</div>
                    <div className="text-xs font-bold">${Number(p.bid_usdc).toLocaleString()}</div>
                  </div>
                </Link>
              ))}
              {proposals.length === 0 && (
                <p className="text-sm text-muted-foreground">No proposals submitted yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}
