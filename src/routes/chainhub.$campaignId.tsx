import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { ArrowLeft, Trophy, Clock, CheckCircle2, XCircle, Upload, Lock } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { useChainhubRole } from "@/hooks/use-chainhub-role";
import {
  getCampaign, listTasks, listSubmissions, submitTask, reviewSubmission,
  CATEGORY_LABEL, CONTRIBUTION_LABEL, REWARD_LABEL,
} from "@/lib/chainhub";
import { claimCampaignReward } from "@/lib/distribution";

export const Route = createFileRoute("/chainhub/$campaignId")({
  head: ({ params }) => ({
    meta: [
      { title: `Campaign · ChainHub | WORK CHAIN` },
      { name: "description", content: `ChainHub campaign ${params.campaignId}` },
      { property: "og:type", content: "article" },
    ],
  }),
  errorComponent: ({ error }) => (
    <ResponsiveLayout><div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="font-display font-black text-2xl">Something went wrong</h1>
      <p className="mt-2 text-muted-foreground">{error.message}</p>
    </div></ResponsiveLayout>
  ),
  notFoundComponent: () => (
    <ResponsiveLayout><div className="mx-auto max-w-2xl px-6 py-20 text-center">
      <h1 className="font-display font-black text-2xl">Campaign not found</h1>
      <Link to="/chainhub" className="mt-4 inline-block text-primary underline">Back to ChainHub</Link>
    </div></ResponsiveLayout>
  ),
  component: CampaignDetail,
});

function CampaignDetail() {
  const { campaignId } = Route.useParams();
  const { address } = useAccount();
  const { role } = useChainhubRole();
  const qc = useQueryClient();
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofText, setProofText] = useState("");

  const { data: campaign, isLoading } = useQuery({
    queryKey: ["chainhub", "campaign", campaignId],
    queryFn: async () => {
      const c = await getCampaign(campaignId);
      if (!c) throw notFound();
      return c;
    },
  });
  const { data: tasks = [] } = useQuery({
    queryKey: ["chainhub", "tasks", campaignId],
    queryFn: () => listTasks(campaignId),
  });
  const { data: submissions = [] } = useQuery({
    queryKey: ["chainhub", "submissions", campaignId],
    queryFn: () => listSubmissions({ campaign_id: campaignId }),
  });

  const isOwner = !!(campaign && address && campaign.owner_address === address.toLowerCase());
  const canContribute = role === "contributor" && !isOwner;

  const submit = useMutation({
    mutationFn: async (taskId: string) => {
      if (!address) throw new Error("Connect wallet");
      if (!canContribute) throw new Error("Only freelancer accounts can contribute to quests.");
      await submitTask({
        task_id: taskId,
        campaign_id: campaignId,
        submitter_address: address,
        proof_url: proofUrl || undefined,
        proof_text: proofText || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Submission sent for review");
      setOpenTaskId(null); setProofUrl(""); setProofText("");
      qc.invalidateQueries({ queryKey: ["chainhub", "submissions", campaignId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const review = useMutation({
    mutationFn: async (input: { id: string; status: "approved" | "rejected" }) => {
      if (!address) throw new Error("Connect wallet");
      await reviewSubmission({ ...input, reviewer_address: address });
    },
    onSuccess: () => {
      toast.success("Reviewed");
      qc.invalidateQueries({ queryKey: ["chainhub", "submissions", campaignId] });
    },
  });

  if (isLoading || !campaign) {
    return <ResponsiveLayout><div className="mx-auto max-w-4xl px-6 py-20"><div className="h-8 w-64 bg-muted animate-pulse rounded" /></div></ResponsiveLayout>;
  }

  const mySubs = submissions.filter((s) => address && s.submitter_address === address.toLowerCase());

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
        <Link to="/chainhub" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" /> All campaigns
        </Link>

        <div className="rounded-xl border border-border bg-card p-6 md:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            {CATEGORY_LABEL[campaign.category]}
          </div>
          <h1 className="mt-2 font-display font-black text-3xl md:text-4xl">{campaign.title}</h1>
          <p className="mt-3 text-muted-foreground whitespace-pre-wrap">{campaign.description}</p>

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-border">
            <Stat label="Reward pool" value={`$${Number(campaign.reward_pool_usdc).toLocaleString()}`} />
            <Stat label="Tasks" value={String(tasks.length)} />
            <Stat label="Participants" value={String(campaign.participant_count)} />
            <Stat label="Submissions" value={String(campaign.submission_count)} />
          </div>
        </div>

        {/* Tasks */}
        <div className="mt-8">
          <h2 className="font-display font-black text-2xl mb-4">Tasks</h2>
          {tasks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
              No tasks published yet.
            </div>
          ) : (
            <div className="space-y-3">
              {tasks.map((t) => {
                const already = mySubs.find((s) => s.task_id === t.id);
                const open = openTaskId === t.id;
                return (
                  <div key={t.id} className="rounded-lg border border-border bg-card p-5">
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-muted text-xs font-semibold">{CONTRIBUTION_LABEL[t.contribution_type]}</span>
                          <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-semibold inline-flex items-center gap-1">
                            <Trophy className="h-3 w-3" /> {t.reward_amount > 0 ? `${t.reward_amount} ` : ""}{REWARD_LABEL[t.reward_type]}
                          </span>
                        </div>
                        <h3 className="mt-2 font-semibold">{t.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap">{t.description}</p>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        {already ? (
                          <div className="flex items-center gap-2">
                            <SubmissionBadge status={already.status} />
                            {already.status === "approved" && (
                              <button
                                onClick={async () => {
                                  try {
                                    await claimCampaignReward({
                                      campaignId: Number(campaignId),
                                      participantAddress: address!,
                                      rewardAmountCgt: t.reward_amount || 50,
                                    });
                                    toast.success(`Claimed ${t.reward_amount || 50} Native WORK CGT Reward!`);
                                    qc.invalidateQueries({ queryKey: ["chainhub", "submissions", campaignId] });
                                  } catch (e: any) {
                                    toast.error(e?.message || "Failed to claim reward");
                                  }
                                }}
                                className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                              >
                                Claim CGT Reward
                              </button>
                            )}
                          </div>
                        ) : !address ? (
                          <UserConnectButton />
                        ) : isOwner ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground">
                            <Lock className="h-3.5 w-3.5" /> Your quest
                          </span>
                        ) : !canContribute ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-3 py-2 text-xs font-semibold text-muted-foreground">
                            <Lock className="h-3.5 w-3.5" /> Organisations can't contribute
                          </span>
                        ) : (
                          <button onClick={() => setOpenTaskId(open ? null : t.id)} className="px-3 py-2 rounded-md bg-foreground text-background text-sm font-semibold hover:opacity-90 inline-flex items-center gap-1">
                            <Upload className="h-4 w-4" /> {open ? "Cancel" : "Submit"}
                          </button>
                        )}
                      </div>

                    </div>

                    {open && (
                      <div className="mt-4 pt-4 border-t border-border space-y-3">
                        <input
                          type="url"
                          value={proofUrl}
                          onChange={(e) => setProofUrl(e.target.value)}
                          placeholder="Proof URL (tweet, PR, video, doc)"
                          className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm"
                        />
                        <textarea
                          value={proofText}
                          onChange={(e) => setProofText(e.target.value)}
                          rows={3}
                          placeholder="Notes for reviewer (optional)"
                          className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm"
                        />
                        <button
                          onClick={() => submit.mutate(t.id)}
                          disabled={submit.isPending || (!proofUrl && !proofText)}
                          className="px-4 py-2 rounded-md bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-50"
                        >
                          {submit.isPending ? "Submitting…" : "Send submission"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Reviewer panel */}
        {isOwner && (
          <div className="mt-10">
            <h2 className="font-display font-black text-2xl mb-4">Submissions to review</h2>
            {submissions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                No submissions yet.
              </div>
            ) : (
              <div className="space-y-3">
                {submissions.map((s) => (
                  <div key={s.id} className="rounded-lg border border-border bg-card p-4">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="min-w-0">
                        <div className="text-xs text-muted-foreground font-mono truncate">{s.submitter_address}</div>
                        {s.proof_url && <a href={s.proof_url} target="_blank" rel="noopener noreferrer" className="text-sm text-primary underline break-all">{s.proof_url}</a>}
                        {s.proof_text && <p className="mt-1 text-sm">{s.proof_text}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <SubmissionBadge status={s.status} />
                        {s.status === "pending" && (
                          <>
                            <button onClick={() => review.mutate({ id: s.id, status: "approved" })} className="px-3 py-1.5 rounded-md bg-success text-success-foreground text-xs font-semibold">Approve</button>
                            <button onClick={() => review.mutate({ id: s.id, status: "rejected" })} className="px-3 py-1.5 rounded-md bg-destructive text-destructive-foreground text-xs font-semibold">Reject</button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </ResponsiveLayout>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 font-display font-bold text-lg">{value}</div>
    </div>
  );
}

function SubmissionBadge({ status }: { status: "pending" | "approved" | "rejected" }) {
  if (status === "approved") return <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-success/10 text-success text-xs font-semibold"><CheckCircle2 className="h-3 w-3" /> Approved</span>;
  if (status === "rejected") return <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-destructive/10 text-destructive text-xs font-semibold"><XCircle className="h-3 w-3" /> Rejected</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-warning/15 text-warning text-xs font-semibold"><Clock className="h-3 w-3" /> Pending</span>;
}
