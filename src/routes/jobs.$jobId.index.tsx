import { FiatOnrampModal } from "@/components/fiat-onramp-modal";
import { CreditCard, ArrowLeft, ShieldCheck, CheckCircle2, MapPin, Clock, DollarSign, Briefcase } from "lucide-react";
import { VerifiedBadge } from "@/components/verified-badge";
import { toast } from "sonner";
import { ErrandVideoRecorder } from "@/components/errand-video-recorder";
import { BurnerChat } from "@/components/burner-chat";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { ContractRoom } from "@/components/contract-room";
import { EscrowPanel } from "@/components/escrow-panel";
import { ResponsiveLayout } from "@/components/responsive-layout";
import {
  getJob,
  listProposalsForJob,
  shortAddress,
  normalizeAddress,
} from "@/lib/marketplace";
import { openWalletError } from "@/components/wallet-error-modal";
import { RoleNotice } from "@/components/role-notice";
import { useAccountRole } from "@/hooks/use-account-role";
import { useServerFn } from "@tanstack/react-start";
import { applyToJob, applyCost } from "@/lib/wallet.functions";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/jobs/$jobId/")({
  head: ({ params }) => ({
    meta: [
      { title: `Job Opportunity #${params.jobId.slice(0, 8)} | WorkChain Escrow` },
      { name: "description", content: "View verified job listing, project milestone budget in USDC, and apply with on-chain reputation on WorkChain." },
      { property: "og:title", content: `Web3 Job Listing #${params.jobId.slice(0, 8)} | WorkChain` },
      { property: "og:description", content: "Apply to verified crypto and blockchain projects with 0% platform fee and guaranteed smart escrow payouts." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `https://workchain.website/jobs/${params.jobId}` },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:title", content: `Web3 Job Listing #${params.jobId.slice(0, 8)} | WorkChain` },
      { name: "twitter:description", content: "Apply to verified crypto and blockchain projects with 0% platform fee and guaranteed smart escrow payouts." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: `https://workchain.website/jobs/${params.jobId}` }],
  }),
  component: JobDetailPage,
  errorComponent: ({ error, reset }: { error: Error; reset: () => void }) => {
    const router = useRouter();
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-20 text-center">
          <h1 className="text-xl font-semibold">Couldn't load this job</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
          <button
            className="mt-6 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Try again
          </button>
        </div>
      </ResponsiveLayout>
    );
  },
  notFoundComponent: () => (
    <ResponsiveLayout>
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-20 text-center">
        <h1 className="text-2xl font-bold">Job not found</h1>
        <Link to="/jobs" className="mt-4 inline-block text-primary font-semibold hover:underline">
          Back to jobs
        </Link>
      </div>
    </ResponsiveLayout>
  ),
});

function JobDetailPage() {
  const { jobId } = Route.useParams();
  const { address, isConnected } = useAccount();
  const role = useAccountRole();

  const qc = useQueryClient();

  const { data: job, isLoading } = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => getJob(jobId),
  });

  const { data: proposals = [] } = useQuery({
    queryKey: ["proposals", jobId],
    queryFn: () => listProposalsForJob(jobId),
  });

  const [message, setMessage] = useState("");
  const [bid, setBid] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showCardFundingModal, setShowCardFundingModal] = useState(false);

  const { data: stakingStatus } = useQuery({
    queryKey: ["abstract-staking-status", address],
    queryFn: () => getUserAbstractStakingStatus(address!),
    enabled: !!address,
  });

  const isOwner = !!(
    address &&
    job?.client_address &&
    normalizeAddress(address) === normalizeAddress(job.client_address)
  );

  const isSelectedFreelancer = !!(
    address &&
    job?.assigned_freelancer &&
    normalizeAddress(address) === normalizeAddress(job.assigned_freelancer)
  );

  const isErrand = job?.job_type === "errand";

  if (isLoading) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 text-center text-muted-foreground animate-pulse">
          Loading job details...
        </div>
      </ResponsiveLayout>
    );
  }

  if (!job) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 text-center">
          <h1 className="text-2xl font-bold">Job not found</h1>
          <Link to="/jobs" className="mt-4 inline-block text-primary font-semibold hover:underline">
            Back to jobs
          </Link>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        
        {/* Back Link */}
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all jobs
        </Link>

        {/* Job Header Card */}
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="capitalize font-bold text-foreground">{job.job_type || "Fixed Price"}</span>
                <span>•</span>
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3 text-primary" /> {job.location || "Remote"}</span>
                <span>•</span>
                <span className="capitalize">{job.experience_level || "Intermediate"}</span>
              </div>
              <h1 className="font-display font-black text-2xl sm:text-3xl md:text-4xl tracking-tight text-foreground">
                {job.title}
              </h1>
            </div>

            <div className="sm:text-right shrink-0 space-y-1">
              <div className="text-2xl sm:text-3xl font-black text-foreground font-display">
                ${Number(job.budget_usdc || 500).toLocaleString()} <span className="text-sm font-normal text-muted-foreground">USDC</span>
              </div>
              <div className="text-xs font-bold text-emerald-600 flex items-center sm:justify-end gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Escrow Protected
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-3 pt-4 border-t border-border">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Project Description</h3>
            <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>

          {/* Tags */}
          {Array.isArray(job.tags) && job.tags.length > 0 && (
            <div className="space-y-2 pt-4 border-t border-border">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {job.tags.map((tag) => (
                  <span key={tag} className="px-3 py-1 bg-muted rounded-full text-xs font-semibold border border-border">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Client Details & CTA */}
          <div className="pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                {job.client_address ? job.client_address.slice(2, 4).toUpperCase() : "AN"}
              </div>
              <div>
                <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span>Client: {job.client_address ? shortAddress(job.client_address) : "Anonymous"}</span>
                  <VerifiedBadge address={job.client_address} size="sm" />
                </div>
                <div className="text-[11px] text-muted-foreground">Payment verified on WorkChain</div>
              </div>
            </div>

            {!isOwner && job.status === "open" && (
              role.isClient && !role.isFreelancer ? (
                <div className="text-xs font-semibold text-muted-foreground bg-muted border border-border px-3 py-2 rounded-xl">
                  Client Account Active (Switch to Freelancer in Dashboard to apply)
                </div>
              ) : (
                <Link
                  to="/jobs/$jobId/apply"
                  params={{ jobId: job.id }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-foreground text-background px-6 py-3 font-bold text-sm shadow-md hover:opacity-90 transition"
                >
                  Apply for this Job →
                </Link>
              )
            )}
          </div>
        </div>

        {/* Escrow Panel for active contract */}
        {job.escrow_enabled !== false && (
          <EscrowPanel job={job as any} proposals={proposals as any} />
        )}

        {/* Contract Room (when freelancer selected or for communication) */}
        {(isOwner || isSelectedFreelancer) && (
          <ContractRoom jobId={job.id} />
        )}

        {/* Physical Errand Video Recorder */}
        {isErrand && (isOwner || isSelectedFreelancer) && (
          <ErrandVideoRecorder jobId={job.id} />
        )}

        <FiatOnrampModal
          isOpen={showCardFundingModal}
          onClose={() => setShowCardFundingModal(false)}
          defaultAddress={address || ""}
          defaultAmountUsd={job?.budget_usdc || 100}
          jobTitle={job?.title}
        />
      </section>
    </ResponsiveLayout>
  );
}
