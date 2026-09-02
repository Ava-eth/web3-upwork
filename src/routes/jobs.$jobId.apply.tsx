import { computeApplyCost } from "@/lib/apply-fees";
import { Building2, HelpCircle, ArrowLeft, Send, ShieldCheck, Wallet, Loader2, AlertCircle, AlertTriangle } from "lucide-react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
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
      { name: "description", content: "Submit a proposal for freelance jobs on WORK CHAIN." },
    ],
  }),
});

function JobApplyPage() {
  const { jobId } = Route.useParams();
  const navigate = useNavigate();
  const { address, isConnected } = useAccount();
  const role = useAccountRole();
  const qc = useQueryClient();

  const { data: stakingStatus } = useQuery({
    queryKey: ["abstract-staking-status", address],
    queryFn: () => getUserAbstractStakingStatus(address!),
    enabled: !!address,
  });

  const { data: job, isLoading } = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => getJob(jobId),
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

  // Calculate why user cannot apply
  const isClientOnly = role.isClient && !role.isFreelancer;
  const isNotConnected = !isConnected || !address;
  const isFreelancerRoleMissing = !role.isFreelancer && !role.canApply;
  const hasInsufficientBalance = Boolean(cost && cost.balance < cost.netCost + cost.gas);

  const canSubmit = !isNotConnected && !isClientOnly && !isFreelancerRoleMissing && !hasInsufficientBalance && !submit.isPending;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isNotConnected) {
      toast.error("Please connect your Web3 wallet first to apply.");
      openWalletError();
      return;
    }

    if (isClientOnly) {
      const msg = "Client accounts cannot submit job proposals. Please switch to Freelancer in your dashboard.";
      toast.error(msg);
      setError(msg);
      return;
    }

    if (isFreelancerRoleMissing) {
      const msg = "Only Freelancer accounts can submit proposals. Please configure a Freelancer role in your dashboard.";
      toast.error(msg);
      setError(msg);
      return;
    }

    if (hasInsufficientBalance) {
      const msg = "Insufficient WORK balance to process proposal attestation.";
      toast.error(msg);
      setError(msg);
      return;
    }

    if (!message.trim()) {
      setError("Please include a cover message explaining your experience.");
      return;
    }

    setError(null);
    submit.mutate({
      job_id: jobId,
      freelancer_address: address,
      message,
      bid_usdc: bid ? parseFloat(bid) : Number(job?.budget_usdc || 500),
    });
  };

  if (isLoading) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16 text-center text-muted-foreground animate-pulse">
          Loading job details...
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        
        {/* Back button */}
        <Link
          to="/jobs/$jobId"
          params={{ jobId }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to job details
        </Link>

        {/* Header summary card */}
        <div className="p-6 rounded-3xl border border-border bg-card shadow-xs space-y-2">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Submitting Proposal For</span>
          <h1 className="font-display font-black text-2xl text-foreground">{job?.title}</h1>
          <div className="text-xs text-muted-foreground flex items-center gap-3 pt-1">
            <span>Client Budget: <strong className="text-foreground">${Number(job?.budget_usdc || 500).toLocaleString()} USDC</strong></span>
            <span>•</span>
            <span>Client: <strong className="font-mono text-foreground">{job?.client_address ? shortAddress(job.client_address) : "Anonymous"}</strong></span>
          </div>
        </div>

        {/* Clear Eligibility / Status Warnings */}
        {isNotConnected ? (
          <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-start gap-3 text-xs">
            <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-bold text-foreground">Wallet Disconnected</h4>
              <p className="text-muted-foreground">
                You must connect a Web3 wallet to submit proposals and receive escrow payments directly.
              </p>
            </div>
          </div>
        ) : isClientOnly ? (
          <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 flex items-start gap-3 text-xs">
            <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h4 className="font-bold text-foreground">Client Account Active</h4>
              <p className="text-muted-foreground">
                Your current active account role is set to <strong>Client</strong>. Clients post jobs and hire talent, but cannot submit job proposals.
              </p>
              <Link
                to="/dashboard"
                className="inline-block font-bold text-primary hover:underline"
              >
                Switch to Freelancer Account in Dashboard →
              </Link>
            </div>
          </div>
        ) : hasInsufficientBalance ? (
          <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/10 flex items-start gap-3 text-xs">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h4 className="font-bold text-foreground">Insufficient WORK Balance</h4>
              <p className="text-muted-foreground">
                You need WORK tokens in your balance to attest to this proposal.
              </p>
              <Link
                to="/dashboard/wallet"
                className="inline-block font-bold text-primary hover:underline"
              >
                Top up your wallet →
              </Link>
            </div>
          </div>
        ) : null}

        {/* Proposal Form */}
        <form onSubmit={onSubmit} className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-6 shadow-xs">
          <h2 className="font-display font-black text-xl text-foreground">Proposal Details</h2>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Your Rate / Bid (USDC)
            </label>
            <input
              type="number"
              value={bid}
              onChange={(e) => setBid(e.target.value)}
              placeholder={String(job?.budget_usdc || 500)}
              className="w-full px-4 py-3 rounded-2xl border border-border bg-background text-sm font-semibold text-foreground outline-none focus:border-primary"
            />
            <p className="text-[11px] text-muted-foreground">
              You will receive 100% of this amount upon milestone release (0% platform cut).
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Cover Letter &amp; Proposal Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              placeholder="Explain how you will deliver this project, share links to relevant work, and outline your timeline..."
              className="w-full p-4 rounded-2xl border border-border bg-background text-sm text-foreground outline-none focus:border-primary resize-none leading-relaxed"
              required
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-xs text-destructive font-semibold">
              {error}
            </div>
          )}

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-muted-foreground">
              Direct smart escrow contract settlement • Zero platform commission
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-foreground text-background px-7 py-3 font-bold text-sm shadow-md hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {submit.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Submitting...</span>
                </>
              ) : isNotConnected ? (
                <span>Connect Wallet to Apply</span>
              ) : isClientOnly ? (
                <span>Client Account (Cannot Apply)</span>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Submit Proposal</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </ResponsiveLayout>
  );
}
