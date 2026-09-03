import { VerifiedBadge } from "@/components/verified-badge";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import {
  Mail, Phone, Globe, Github, Twitter, Linkedin, MapPin, Clock, Briefcase,
  Award, FileText, Video, Building2, Edit3, ExternalLink, Check,
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { StarRating, RatingBreakdown } from "@/components/star-rating";
import { TrustScoreBadge, ReputationLevelBadge, VerificationBadge } from "@/components/trust-score-badge";
import { PremiumLock, SectionCard, EmptyState } from "@/components/premium-lock";
import { ReputationBadge } from "@/components/reputation-badge";
import {
  getProfile, listJobsForClient, listProposalsForFreelancer,
  listOrganisationsForOwner, getAccountTypes,
  normalizeAddress, shortAddress, type Certification,
} from "@/lib/marketplace";
import { getFreelancerTrustScore } from "@/lib/trust-score";
import { getReviewsForUser, calculateAverageRating, getRatingDistribution } from "@/lib/reviews";
import { getPortfolioItems } from "@/lib/portfolio";
import { getUserVerifications } from "@/lib/verifications";

export const Route = createFileRoute("/profile/$address")({
  head: ({ params }) => ({
    meta: [
      { title: `${shortAddress(params.address)} — Web3 Freelancer Profile | WorkChain` },
      { name: "description", content: `View verified Web3 reputation, on-chain portfolio, client reviews, and smart contract credentials for ${shortAddress(params.address)} on WorkChain.` },
      { name: "keywords", content: "Web3 freelancer, blockchain developer profile, on-chain reputation, smart contract portfolio, WorkChain talent" },
      { property: "og:title", content: `Web3 Professional Profile — ${shortAddress(params.address)} | WorkChain` },
      { property: "og:description", content: "On-chain freelance reputation, verified portfolio items, and client ratings on WorkChain." },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: `https://workchain.website/profile/${params.address}` },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:creator", content: "@wrkchain" },
      { name: "twitter:title", content: `Web3 Professional Profile — ${shortAddress(params.address)} | WorkChain` },
      { name: "twitter:description", content: "On-chain freelance reputation, verified portfolio items, and client ratings on WorkChain." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: `https://workchain.website/profile/${params.address}` }],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { address: routeAddress } = Route.useParams();
  const target = normalizeAddress(routeAddress);
  const { address: connected } = useAccount();
  const isOwner = !!connected && normalizeAddress(connected) === target;

  const { data: profile } = useQuery({ queryKey: ["profile", target], queryFn: () => getProfile(target) });
  const { data: viewerProfile } = useQuery({
    queryKey: ["profile", connected?.toLowerCase()],
    queryFn: () => getProfile(connected!),
    enabled: !!connected && !isOwner,
  });
  const { data: accountTypes = [] } = useQuery({
    queryKey: ["account-types", target],
    queryFn: () => getAccountTypes(target),
  });
  const { data: postedJobs = [] } = useQuery({
    queryKey: ["client-jobs", target], queryFn: () => listJobsForClient(target),
  });
  const { data: proposals = [] } = useQuery({
    queryKey: ["freelancer-proposals", target], queryFn: () => listProposalsForFreelancer(target),
  });
  const { data: organisations = [] } = useQuery({
    queryKey: ["organisations", target], queryFn: () => listOrganisationsForOwner(target),
  });
  const { data: trustScore } = useQuery({
    queryKey: ["trust-score", target], queryFn: () => getFreelancerTrustScore(target),
  });
  const { data: reviews = [] } = useQuery({
    queryKey: ["reviews", target], queryFn: () => getReviewsForUser(target),
  });
  const { data: portfolio = [] } = useQuery({
    queryKey: ["portfolio", target], queryFn: () => getPortfolioItems(target),
  });
  const { data: verifications = [] } = useQuery({
    queryKey: ["verifications", target], queryFn: () => getUserVerifications(target),
  });

  const viewerIsPremium = isOwner || !!viewerProfile?.is_premium;
  const canSeePremium = viewerIsPremium;

  const isOrg = accountTypes.includes("client") || organisations.length > 0;
  const isAnon = accountTypes.includes("anonymous");
  const averageRating = calculateAverageRating(reviews);
  const ratingDistribution = getRatingDistribution(reviews);
  const certifications = (profile?.certifications ?? []) as Certification[];
  const verSummary = Object.fromEntries(verifications.map((v) => [v.verification_type, v.verified])) as Record<string, boolean>;

  return (
    <ResponsiveLayout>
      {/* Banner */}
      <div className="relative h-40 sm:h-56 bg-gradient-to-br from-primary/20 via-primary/10 to-background border-b border-border">
        {profile?.banner_url && (
          <img src={profile.banner_url} alt="" className="absolute inset-0 w-full h-full object-cover" />
        )}
      </div>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-16 -mt-16 sm:-mt-20 relative">
        {/* Identity Card */}
        <SectionCard className="!p-6 sm:!p-8">
          <div className="flex flex-col sm:flex-row gap-6">
            <div className="shrink-0">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl object-cover border-4 border-card shadow-lg" />
              ) : (
                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl bg-muted border-4 border-card shadow-lg flex items-center justify-center font-black text-2xl">
                  {(profile?.display_name?.[0] ?? "?").toUpperCase()}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase text-muted-foreground tracking-wide">
                  {isAnon ? "Anonymous" : isOrg ? "Organisation / Client" : "Freelancer"}
                </span>
                <VerifiedBadge address={routeAddress} isOrg={isOrg} showProgress size="sm" />
                {profile?.is_premium && (
                  <span className="text-[10px] font-bold uppercase bg-primary/10 text-primary px-2 py-0.5 rounded">Premium</span>
                )}
                <ReputationBadge tier={(profile?.badge_tier ?? "none") as import("@/lib/reputation").BadgeTier} score={profile?.reputation_score} showScore />
                {trustScore && <ReputationLevelBadge level={trustScore.reputation_level} />}
              </div>

              <h1 className="mt-1 font-display font-black text-3xl md:text-4xl tracking-tight break-words">
                {profile?.display_name || shortAddress(routeAddress)}
              </h1>
              {profile?.title && <p className="mt-1 text-sm font-medium text-muted-foreground">{profile.title}</p>}
              {profile?.tagline && <p className="mt-2 text-sm text-foreground/80 italic">"{profile.tagline}"</p>}

              <div className="mt-2 font-mono text-xs text-muted-foreground break-all">{routeAddress}</div>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                {profile?.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {profile.location}</span>}
                {profile?.timezone && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {profile.timezone}</span>}
                {profile?.availability && <span className="inline-flex items-center gap-1"><Check className="h-3.5 w-3.5 text-success" /> {profile.availability.replace("_", " ")}</span>}
                {typeof profile?.hourly_rate_usdc === "number" && (
                  <span className="font-semibold text-foreground">${profile.hourly_rate_usdc}/hr USDC</span>
                )}
              </div>

              {trustScore && (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <TrustScoreBadge score={trustScore.overall_score} size="lg" />
                  <div className="text-xs text-muted-foreground">
                    {trustScore.jobs_completed} jobs • ${Number(trustScore.total_earned_usdc).toLocaleString()} earned
                  </div>
                  {reviews.length > 0 && (
                    <>
                      <span className="text-muted-foreground">•</span>
                      <StarRating rating={averageRating} showLabel size="sm" />
                      <span className="text-xs text-muted-foreground">({reviews.length})</span>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex sm:flex-col gap-2">
              {isOwner ? (
                <Link to="/dashboard/profile" className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-xs font-bold hover:bg-muted transition">
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </Link>
              ) : (
                <button className="rounded-md bg-foreground text-background px-4 py-2 text-xs font-bold hover:opacity-90 transition">
                  Invite to job
                </button>
              )}
            </div>
          </div>

          {profile?.bio && (
            <p className="mt-6 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap border-t border-border pt-6">
              {profile.bio}
            </p>
          )}

          {profile && profile.skills.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <span key={s} className="text-xs rounded-full bg-muted px-3 py-1.5 font-medium">{s}</span>
              ))}
            </div>
          )}
        </SectionCard>

        <div className="mt-6 grid lg:grid-cols-3 gap-6">
          {/* LEFT — 2 cols */}
          <div className="lg:col-span-2 space-y-6">
            {/* Intro video */}
            {profile?.intro_video_url && (
              <SectionCard title="Intro video">
                <div className="aspect-video rounded-lg overflow-hidden bg-muted">
                  <iframe src={profile.intro_video_url} className="w-full h-full" allowFullScreen title="Intro" />
                </div>
              </SectionCard>
            )}

            {/* Portfolio */}
            <SectionCard title={`Portfolio (${portfolio.length})`}>
              {portfolio.length === 0 ? (
                <EmptyState>No portfolio items yet.</EmptyState>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {portfolio.map((item) => (
                    <div key={item.id} className="rounded-xl border border-border overflow-hidden hover:border-primary/60 transition">
                      {item.thumbnail_url && <img src={item.thumbnail_url} alt={item.title} className="w-full h-40 object-cover" />}
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-semibold text-sm">{item.title}</h3>
                          {item.is_verified && <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"><Check className="h-3 w-3" />Verified</span>}
                        </div>
                        {item.description && <p className="mt-2 text-xs text-muted-foreground line-clamp-2">{item.description}</p>}
                        {item.skills_used.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-1">
                            {item.skills_used.slice(0, 4).map((s) => (
                              <span key={s} className="text-[10px] rounded-full bg-muted px-2 py-0.5">{s}</span>
                            ))}
                          </div>
                        )}
                        <div className="mt-3 flex gap-3 text-xs">
                          {item.live_url && <a href={item.live_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Live</a>}
                          {item.github_url && <a href={item.github_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">GitHub</a>}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>

            {/* Reviews */}
            <SectionCard title={`Reviews (${reviews.length})`}>
              {reviews.length === 0 ? (
                <EmptyState>No reviews yet.</EmptyState>
              ) : (
                <div className="grid sm:grid-cols-[220px_1fr] gap-6">
                  <div className="rounded-xl border border-border p-4 text-center">
                    <div className="text-4xl font-black">{averageRating.toFixed(1)}</div>
                    <StarRating rating={averageRating} size="sm" className="justify-center mt-1" />
                    <div className="text-xs text-muted-foreground mt-1">{reviews.length} review{reviews.length === 1 ? "" : "s"}</div>
                    <div className="mt-4"><RatingBreakdown ratings={ratingDistribution} totalReviews={reviews.length} /></div>
                  </div>
                  <div className="space-y-3">
                    {reviews.slice(0, 5).map((r) => (
                      <div key={r.id} className="rounded-lg border border-border p-4">
                        <div className="flex items-start justify-between gap-3">
                          <StarRating rating={r.rating} size="sm" />
                          <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
                        </div>
                        {r.title && <h4 className="mt-2 font-semibold text-sm">{r.title}</h4>}
                        <p className="mt-2 text-sm text-foreground/85">{r.comment}</p>
                        {r.would_work_again && <div className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground"><Check className="h-3 w-3" />Would work again</div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </SectionCard>

            {/* Work history */}
            <SectionCard title="Work history">
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <div className="text-xs font-bold uppercase text-muted-foreground mb-2">Jobs posted ({postedJobs.length})</div>
                  <div className="space-y-2">
                    {postedJobs.slice(0, 5).map((j) => (
                      <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }} className="block rounded-lg border border-border p-3 hover:border-primary/60 transition">
                        <div className="font-semibold text-sm line-clamp-1">{j.title}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {j.contract_type === "hourly" ? `$${j.hourly_rate_min}-${j.hourly_rate_max}/hr` : `$${Number(j.budget_usdc ?? 0).toLocaleString()}`}
                        </div>
                      </Link>
                    ))}
                    {postedJobs.length === 0 && <EmptyState>No jobs posted.</EmptyState>}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-bold uppercase text-muted-foreground mb-2">Proposals ({proposals.length})</div>
                  <div className="space-y-2">
                    {proposals.slice(0, 5).map((p) => (
                      <Link key={p.id} to="/jobs/$jobId" params={{ jobId: p.job_id }} className="block rounded-lg border border-border p-3 hover:border-primary/60 transition">
                        <div className="flex justify-between items-start gap-2">
                          <div className="text-sm">${Number(p.bid_usdc).toLocaleString()} bid</div>
                          <div className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            p.status === "accepted" ? "bg-success/10 text-success" :
                            p.status === "rejected" ? "bg-destructive/10 text-destructive" :
                            "bg-muted text-muted-foreground"
                          }`}>{p.status}</div>
                        </div>
                      </Link>
                    ))}
                    {proposals.length === 0 && <EmptyState>No proposals.</EmptyState>}
                  </div>
                </div>
              </div>
            </SectionCard>

            {/* Organisations (only for client/org profiles) */}
            {isOrg && (
              <SectionCard title={`Organisations (${organisations.length})`}>
                {organisations.length === 0 ? (
                  <EmptyState>No organisations yet.</EmptyState>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    {organisations.map((o) => (
                      <div key={o.id} className="rounded-lg border border-border p-4 flex gap-3">
                        {o.logo_url ? (
                          <img src={o.logo_url} alt={o.name} className="h-12 w-12 rounded-lg object-cover" />
                        ) : (
                          <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center"><Building2 className="h-5 w-5 text-muted-foreground" /></div>
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-sm truncate">{o.name}</div>
                          {o.description && <div className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{o.description}</div>}
                          {o.website && <a href={o.website} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-1 inline-flex items-center gap-1">Visit <ExternalLink className="h-3 w-3" /></a>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            )}
          </div>

          {/* RIGHT sidebar */}
          <div className="space-y-6">
            {/* Contact — premium gated */}
            <SectionCard title="Contact">
              <PremiumLock
                unlocked={canSeePremium}
                label="Contact details locked"
                description="Premium members can view email, phone and direct message this professional."
              >
                <ul className="space-y-2 text-sm">
                  {profile?.email && <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> <a href={`mailto:${profile.email}`} className="hover:underline break-all">{profile.email}</a></li>}
                  {profile?.phone && <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {profile.phone}</li>}
                  {profile?.website && <li className="flex items-center gap-2"><Globe className="h-4 w-4 text-muted-foreground" /> <a href={profile.website} target="_blank" rel="noopener noreferrer" className="hover:underline break-all">{profile.website}</a></li>}
                  {!profile?.email && !profile?.phone && !profile?.website && <EmptyState>No contact info shared.</EmptyState>}
                </ul>
              </PremiumLock>
            </SectionCard>

            {/* Verifications */}
            <SectionCard title="Verifications">
              {verifications.length === 0 ? (
                <EmptyState>No verifications yet.</EmptyState>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {verSummary.github && <VerificationBadge type="github" verified size="sm" />}
                    {verSummary.ens && <VerificationBadge type="ens" verified size="sm" />}
                    {verSummary.email && <VerificationBadge type="email" verified size="sm" />}
                    {verSummary.kyc && <VerificationBadge type="kyc" verified size="sm" />}
                    {verSummary.developer && <VerificationBadge type="developer" verified size="sm" />}
                    {verSummary.company && <VerificationBadge type="company" verified size="sm" />}
                  </div>
                  <PremiumLock unlocked={canSeePremium} label="Verification details locked" description="Premium members can see full verification records and providers." compact>
                    <ul className="space-y-2 text-xs">
                      {verifications.filter(v => v.verified).map((v) => (
                        <li key={v.id} className="flex items-center justify-between gap-2 py-1 border-b border-border last:border-0">
                          <span className="font-semibold capitalize">{v.verification_type}</span>
                          <span className="text-muted-foreground">{v.provider ?? "on-chain"} • {v.verified_at ? new Date(v.verified_at).toLocaleDateString() : "—"}</span>
                        </li>
                      ))}
                    </ul>
                  </PremiumLock>
                </>
              )}
            </SectionCard>

            {/* Resume — premium gated */}
            <SectionCard title="Resume / CV">
              <PremiumLock unlocked={canSeePremium} label="Resume locked" description="Premium members can download the full CV." compact>
                {profile?.resume_url ? (
                  <a href={profile.resume_url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-semibold hover:bg-muted transition">
                    <FileText className="h-4 w-4" />
                    {profile.resume_filename ?? "Download resume"}
                  </a>
                ) : <EmptyState>No resume uploaded.</EmptyState>}
              </PremiumLock>
            </SectionCard>

            {/* Certifications — premium gated */}
            <SectionCard title={`Certifications (${certifications.length})`}>
              <PremiumLock unlocked={canSeePremium} label="Certifications locked" description="Premium members can see all certifications and credentials." compact>
                {certifications.length === 0 ? (
                  <EmptyState>No certifications listed.</EmptyState>
                ) : (
                  <ul className="space-y-3">
                    {certifications.map((c, i) => (
                      <li key={i} className="text-sm">
                        <div className="flex items-start gap-2">
                          <Award className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="font-semibold">{c.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {c.issuer}{c.issuer && c.year && " • "}{c.year}
                            </div>
                            {c.url && <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">View credential</a>}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </PremiumLock>
            </SectionCard>

            {/* Languages */}
            {profile?.languages && profile.languages.length > 0 && (
              <SectionCard title="Languages">
                <div className="flex flex-wrap gap-2">
                  {profile.languages.map((l) => (
                    <span key={l} className="text-xs rounded-full bg-muted px-3 py-1">{l}</span>
                  ))}
                </div>
              </SectionCard>
            )}

            {/* Social links */}
            <SectionCard title="Links">
              <ul className="space-y-2 text-sm">
                {profile?.github && <SocialRow icon={<Github className="h-4 w-4" />} label="GitHub" value={profile.github} href={`https://github.com/${profile.github}`} />}
                {profile?.twitter && <SocialRow icon={<Twitter className="h-4 w-4" />} label="Twitter" value={profile.twitter} href={`https://x.com/${profile.twitter}`} />}
                {profile?.linkedin && <SocialRow icon={<Linkedin className="h-4 w-4" />} label="LinkedIn" value={profile.linkedin} href={`https://linkedin.com/in/${profile.linkedin}`} />}
                {!profile?.github && !profile?.twitter && !profile?.linkedin && <EmptyState>No social links.</EmptyState>}
              </ul>
            </SectionCard>

            {/* Stats */}
            <SectionCard title="At a glance">
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Stat label="Experience" value={profile?.years_experience ? `${profile.years_experience}y` : "—"} />
                <Stat label="Jobs done" value={trustScore?.jobs_completed ?? 0} />
                <Stat label="Portfolio" value={portfolio.length} />
                <Stat label="Reviews" value={reviews.length} />
              </dl>
            </SectionCard>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}

function SocialRow({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: string; href: string }) {
  return (
    <li>
      <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-primary transition">
        {icon}
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-medium truncate">{value}</span>
      </a>
    </li>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <dt className="text-[10px] font-bold uppercase text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-black text-lg">{value}</dd>
    </div>
  );
}
