import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { ArrowLeft, Send, ShieldCheck, Wallet, Loader2 } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { getJob, listProposalsForJob, shortAddress } from "@/lib/marketplace";
import { openWalletError } from "@/components/wallet-error-modal";
import { useAccountRole } from "@/hooks/use-account-role";
import { useServerFn } from "@tanstack/react-start";
import { applyToJob, applyCost } from "@/lib/wallet.functions";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { toast } from "sonner";

export const Route = createFileRoute("/jobs/$jobId/apply")({
  component: JobApplyPage,
  head: () => ({
    meta: [
      { title: "Submit Proposal — WORK CHAIN" },
      { name: "description", content: "Apply for Web3 freelance jobs on WORK CHAIN." },
    ],
  }),
});

function JobApplyPage() {
  const { jobId } = Route.useParams();
  const navigate = useNavigate();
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
      toast.success("Proposal submitted successfully!");
      qc.invalidateQueries({ queryKey: ["proposals", jobId] });
      qc.invalidateQueries({ queryKey: ["apply-cost", address, jobId] });
      navigate({ to: "/jobs/$jobId", params: { jobId } });
    },
    onError: (e: Error) => {
      setError(e.message);
      toast.error(e.message, { duration: 5000 });
    },
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected || !address) {
      toast.error("Please connect your Web3 wallet first to apply for jobs.");
      openWalletError();
      return;
    }

    if (!role.isFreelancer && !role.canApply) {
      const roleMsg = "Only Freelancer accounts can submit proposals. Please switch or choose Freelancer in your dashboard.";
      toast.error(roleMsg, {
        action: { label: "Go to Dashboard", onClick: () => navigate({ to: "/dashboard" }) },
        duration: 5000,
      });
      setError(roleMsg);
      return;
    }

    const bidNum = Number(bid || job?.budget_usdc || 0);
    if (!message.trim() || !Number.isFinite(bidNum) || bidNum < 0) {
      const msg = "Please enter a valid cover message and bid amount.";
      toast.error(msg);
      setError(msg);
      return;
    }

    try {
      const status = await getUserAbstractStakingStatus(address);
      if (!status.perks.canApplyJobs) {
        const stakeMsg = `Humanity Level Check: You need to hold or stake at least ${status.thresholds.stake_apply_jobs_threshold} WORK tokens on WorkChain L2 to unlock job applications! (Current holdings: ${status.totalWorkHeld.toFixed(1)} WORK)`;
        toast.error(stakeMsg, {
          action: { label: "Stake WORK", onClick: () => navigate({ to: "/dashboard/staking" }) },
          duration: 6000,
        });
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
        <div className="mx-auto max-w-2xl px-4 py-16 text-center text-muted-foreground">Loading job details...</div>
      </ResponsiveLayout>
    );
  }

  if (!job) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold">Job not found</h1>
          <Link to="/jobs" className="mt-4 inline-block font-semibold text-primary hover:underline">
            Back to open jobs
          </Link>
        </div>
      </ResponsiveLayout>
    );
  }

  const alreadyBid =
    isConnected &&
    address &&
    proposals.some((p) => p.freelancer_address.toLowerCase() === address.toLowerCase());

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12">
        <Link
          to="/jobs/$jobId"
          params={{ jobId }}
          className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to job details
        </Link>

        {/* Job Summary Card */}
        <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-bold uppercase text-primary">{job.status}</div>
              <h1 className="mt-1 font-display font-black text-2xl sm:text-3xl tracking-tight">{job.title}</h1>
              <div className="mt-2 text-xs text-muted-foreground">
                Posted by <span className="font-mono text-foreground font-semibold">{shortAddress(job.client_address)}</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-2xl font-black text-foreground">${Number(job.budget_usdc).toLocaleString()}</div>
              <div className="text-[10px] text-muted-foreground uppercase font-bold">Fixed Budget</div>
            </div>
          </div>
        </div>

        {/* Application Form */}
        <form onSubmit={onSubmit} className="mt-6 rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h2 className="font-bold text-xl text-foreground">Submit Your Proposal</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Apply for this job on WorkChain L2</p>
            </div>
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>

          {alreadyBid && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-600 font-semibold">
              You have already submitted a proposal for this job.
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Your Bid (USDC)
            </label>
            <input
              type="number"
              min={0}
              step="1"
              value={bid}
              onChange={(e) => setBid(e.target.value)}
              placeholder={`Default: $${Number(job.budget_usdc).toLocaleString()}`}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              Cover Letter &amp; Relevant Experience
            </label>
            <textarea
              rows={6}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Explain why you are the right fit for this role, share links to previous work, or describe your approach..."
              required
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            />
          </div>

          {cost && (
            <div className="rounded-xl border border-border bg-muted/50 p-4 text-xs space-y-1">
              <div className="font-bold text-sm text-foreground flex items-center justify-between">
                <span>Application Fee: {cost.total.toFixed(2)} WORK</span>
                <span className="font-semibold text-muted-foreground text-xs">In-App Balance: {cost.balance.toFixed(2)} WORK</span>
              </div>
              <p className="text-muted-foreground">
                Bond ${cost.bondUsd.toFixed(2)} ({cost.fee.toFixed(2)} WORK) + Gas {cost.gas.toFixed(2)} WORK.
              </p>
            </div>
          )}

          {error && <p className="text-xs font-bold text-destructive">{error}</p>}

          <button
            type="submit"
            disabled={submit.isPending || alreadyBid}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-foreground px-6 py-3.5 text-sm font-bold text-background transition hover:opacity-90 disabled:opacity-50"
          >
            {submit.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isConnected ? (
              <Send className="h-4 w-4" />
            ) : (
              <Wallet className="h-4 w-4" />
            )}
            <span>{submit.isPending ? "Submitting Proposal..." : isConnected ? "Submit Proposal" : "Connect Wallet to Apply"}</span>
          </button>
        </form>
      </section>
    </ResponsiveLayout>
  );
}
