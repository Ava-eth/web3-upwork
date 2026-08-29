import { FiatOnrampModal } from "@/components/fiat-onramp-modal";
import { CreditCard } from "lucide-react";
import { VerifiedBadge } from "@/components/verified-badge";
import { toast } from "sonner";
import { ErrandVideoRecorder } from "@/components/errand-video-recorder";
import { BurnerChat } from "@/components/burner-chat";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { ArrowLeft } from "lucide-react";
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


export const Route = createFileRoute("/jobs/$jobId")({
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

  const runApply = useServerFn(applyToJob);
  const runApplyCost = useServerFn(applyCost);

  const { data: cost } = useQuery({
    queryKey: ["apply-cost", address, jobId],
    queryFn: () => runApplyCost({ data: { wallet: address!, jobId } }),
    enabled: !!address && role.canApply,
  });

  const submit = useMutation({
    mutationFn: (v: { job_id: string; freelancer_address: string; message: string; bid_usdc: number }) =>
      runApply({ data: { wallet: v.freelancer_address, jobId: v.job_id, message: v.message, bidUsdc: v.bid_usdc } }),
    onSuccess: () => {
      setMessage("");
      setBid("");
      setError(null);
      toast.success("Proposal submitted successfully!");
      qc.invalidateQueries({ queryKey: ["proposals", jobId] });
      qc.invalidateQueries({ queryKey: ["apply-cost", address, jobId] });
      qc.invalidateQueries({ queryKey: ["custodial-wallet", address] });
    },
    onError: (e: Error) => {
      setError(e.message);
      toast.error(e.message, { duration: 5000 });
    },
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected || !address) {
      toast.error("Please connect your Web3 wallet first to apply for this job.");
      openWalletError();
      return;
    }

    if (!role.isFreelancer && !role.canApply) {
      const roleMsg = "Only Freelancer accounts can submit proposals. Please switch or choose Freelancer in your dashboard.";
      toast.error(roleMsg, { duration: 5000 });
      setError(roleMsg);
      return;
    }

    const bidNum = Number(bid || job?.budget_usdc || 0);
    if (!message.trim() || !Number.isFinite(bidNum) || bidNum < 0) {
      const msg = "Please enter a message and a valid bid.";
      toast.error(msg);
      setError(msg);
      return;
    }

    // Abstract Staking Engine: Check live WORK holdings vs customizable threshold
    try {
      const status = await getUserAbstractStakingStatus(address);
      if (!status.perks.canApplyJobs) {
        const stakeMsg = `Humanity Level Check: You need to hold or stake at least ${status.thresholds.stake_apply_jobs_threshold} WORK tokens on WorkChain L2 to unlock job applications! (Current holdings: ${status.totalWorkHeld.toFixed(1)} WORK)`;
        toast.error(stakeMsg, { duration: 6000 });
        setError(stakeMsg);
        return;
      }
    } catch {
      // fallback
    }

    submit.mutate({
      job_id: jobId,
      freelancer_address: address,
      message: message.trim(),
      bid_usdc: bidNum,
    });
  };

  if (isLoading) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 sm:py-16 text-sm text-muted-foreground">Loading…</div>
      </ResponsiveLayout>
    );
  }

  if (!job) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 sm:py-20 text-center">
          <h1 className="text-2xl font-bold">Job not found</h1>
          <Link to="/jobs" className="mt-4 inline-block text-primary font-semibold hover:underline">
            Back to jobs
          </Link>
        </div>
      </ResponsiveLayout>
    );
  }

  const isOwner =
    isConnected && address && normalizeAddress(address) === normalizeAddress(job.client_address);
  const alreadyBid =
    isConnected &&
    address &&
    proposals.some((p) => normalizeAddress(p.freelancer_address) === normalizeAddress(address));

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-4 w-4" /> All jobs
        </Link>

        <div className="mt-6 rounded-2xl border border-border bg-card p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="min-w-0">
              <div className="text-xs font-bold text-primary uppercase">{job.status}</div>
              <h1 className="mt-2 font-display font-black text-3xl md:text-4xl tracking-tight">
                {job.title}
              </h1>
              <div className="mt-3 text-sm text-muted-foreground">
                Posted by{" "}
                <Link
                  to="/profile/$address"
                  params={{ address: job.client_address }}
                  className="font-mono font-semibold text-foreground hover:underline"
                >
                  {shortAddress(job.client_address)}
                </Link>
              </div>
            </div>
            <div className="text-right flex flex-col items-end gap-3">
              <div>
                <div className="text-3xl font-black">{Number(job.budget_usdc).toLocaleString()} WORK</div>
                <div className="text-xs text-muted-foreground">USDC budget</div>
              </div>
              {!isOwner && job.status === "open" && (
                role.isClient && !role.isFreelancer ? (
                  <div className="text-right">
                    <span className="text-[11px] font-semibold text-muted-foreground bg-muted border border-border px-3 py-1.5 rounded-xl inline-block">
                      Client Account Active (Switch to Freelancer to apply)
                    </span>
                  </div>
                ) : (
                  <Link
                    to="/jobs/$jobId/apply"
                    params={{ jobId: job.id }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-foreground text-background px-5 py-2.5 text-sm font-bold shadow-md transition hover:-translate-y-px hover:shadow-lg"
                  >
                    Apply Now →
                  </Link>
                )
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {job.tags.map((t) => (
              <span key={t} className="text-xs rounded-full bg-muted px-2 py-1 font-medium">
                {t}
              </span>
            ))}
          </div>

          <div className="mt-8 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
            {job.description}
          </div>
        </div>

        <div className="mt-8">
          <EscrowPanel job={job as never} proposals={proposals as never} />
        </div>

        {((job as any).job_type === "errand" || job.tags.includes("errands")) && (
          <div className="mt-8 space-y-6">
            <BurnerChat jobId={job.id} isPremiumUser={true} />
            <ErrandVideoRecorder jobId={job.id} />
          </div>
        )}
        <div className="mt-8">
          <ContractRoom jobId={job.id} />
        </div>

        <div className="mt-10">
          <h2 className="font-display font-black text-2xl tracking-tight">
            Proposals ({proposals.length})
          </h2>
          <div className="mt-4 space-y-3">
            {proposals.map((p) => (
              <div key={p.id} className="rounded-xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Link
                      to="/profile/$address"
                      params={{ address: p.freelancer_address }}
                      className="font-mono text-sm font-bold text-primary hover:underline flex items-center gap-1.5"
                    >
                      <span>{shortAddress(p.freelancer_address)}</span>
                    </Link>
                    {normalizeAddress(job.assigned_freelancer) === normalizeAddress(p.freelancer_address) && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-success/10 text-success border border-success/30">
                        Selected Candidate
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-foreground">${Number(p.bid_usdc).toLocaleString()}</div>
                    <div className="text-[10px] text-muted-foreground">Fixed Job Price ({Number(job.budget_usdc).toLocaleString()} WORK)</div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{p.message}</p>
                {isOwner && (
                  <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-border/60 text-xs">
                    <Link
                      to="/jobs/$jobId"
                      params={{ jobId: job.id }}
                      className="px-3 py-1.5 rounded-lg border border-border bg-muted font-bold hover:bg-muted/80 transition"
                    >
                      💬 Interview Candidate
                    </Link>
                    <span className="text-muted-foreground text-[11px]">
                      (Fixed price: {Number(job.budget_usdc).toLocaleString()} WORK USDC)
                    </span>
                  </div>
                )}
              </div>
            ))}
            {proposals.length === 0 && (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No proposals submitted yet.
              </div>
            )}
          </div>
        </div>

        {!isOwner && isConnected && !role.isLoading && !role.canApply && (
          <div className="mt-10">
            <RoleNotice
              title={role.isClient ? "Client accounts can't bid on jobs" : "Choose an account type first"}
              body={
                role.isClient
                  ? "You're acting as a hiring account. Add a freelancer account if you also want to take on work — your wallet and reputation carry over."
                  : "Pick a freelancer account to apply for work on WORK CHAIN."
              }
              actionLabel={role.isClient ? "Add a freelancer account" : "Open dashboard"}
              actionTo={role.isClient ? "/dashboard/staking" : "/dashboard"}
            />
          </div>
        )}

        {!isOwner && job.status === "open" && (!isConnected || role.canApply) && (

          <form onSubmit={onSubmit} className="mt-10 rounded-2xl border border-border bg-card p-6">
            <h3 className="font-bold text-xl">Submit a proposal</h3>
            {alreadyBid && (
              <p className="mt-2 text-sm text-muted-foreground">
                You've already bid on this job. Submitting will fail.
              </p>
            )}
            <div className="mt-4 space-y-4">
              <div>
                <label className="text-sm font-semibold">Your bid (USDC)</label>
                <input
                  type="number"
                  min={0}
                  step="1"
                  value={bid}
                  onChange={(e) => setBid(e.target.value)}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  placeholder="e.g. 2500"
                />
              </div>
              <div>
                <label className="text-sm font-semibold">Cover message</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  maxLength={2000}
                  className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  placeholder="Tell the client why you're the right fit and share relevant on-chain work."
                />
              </div>
              {cost && (
                <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs">
                  <div className="font-bold text-sm">
                    Application cost: {cost.total.toFixed(2)} WORK
                    <span className="ml-2 font-semibold text-muted-foreground">non-refundable bond</span>
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    {cost.label} — client-set bond ${cost.bondUsd.toFixed(2)} ({cost.fee.toFixed(2)} WORK) + metered gas{" "}
                    {cost.gas.toFixed(2)} WORK.
                  </div>
                  <div className="mt-1 text-muted-foreground">
                    Split: {cost.burned.toFixed(2)} WORK burned · {cost.toStakers.toFixed(2)} WORK to stakers
                    {cost.rebate > 0 && ` · ${cost.rebate.toFixed(2)} WORK credited back (WORK Refund)`}.
                  </div>
                  <div className="mt-1 text-muted-foreground">{cost.note}</div>
                  <div className="mt-1 text-muted-foreground">
                    In-app balance: <span className="font-semibold text-foreground">{cost.balance.toFixed(2)} WORK</span>{" "}
                    <Link to="/dashboard/wallet" className="font-semibold text-primary hover:underline">Top up</Link>
                  </div>
                </div>
              )}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <button
                type="submit"
                disabled={submit.isPending}
                className="rounded-md bg-foreground text-background px-6 py-3 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
              >
                {submit.isPending ? "Submitting…" : isConnected ? "Submit proposal" : "Connect wallet to bid"}
              </button>
            </div>
          </form>
        )}

        {isOwner && (
          <div className="mt-10 rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            You posted this job. Review proposals above and use the private contract room to talk to your freelancer.
          </div>
        )}
      </section>
      <FiatOnrampModal
        isOpen={showCardFundingModal}
        onClose={() => setShowCardFundingModal(false)}
        defaultAddress={address || ""}
        defaultAmountUsd={job?.budget_usdc || 100}
        jobTitle={job?.title}
      />
    </ResponsiveLayout>
  );
}
