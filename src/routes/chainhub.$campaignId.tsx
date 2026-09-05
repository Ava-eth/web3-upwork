import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount, useWriteContract, useSwitchChain } from "wagmi";
import { ArrowLeft, Trophy, Clock, CheckCircle2, XCircle, Upload, Lock, ShieldCheck, Target, Activity, Compass, Coins, RefreshCw, CheckCircle, Zap, Award, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { useChainhubRole } from "@/hooks/use-chainhub-role";
import {
  getCampaign, listTasks, listSubmissions, submitTask, reviewSubmission, verifyTaskAutomated,
  CATEGORY_LABEL, CONTRIBUTION_LABEL, REWARD_LABEL, type ChainhubTask,
} from "@/lib/chainhub";
import { claimCampaignReward } from "@/lib/distribution";
import { stringToBytes32, generateQuestBadgeMetadata, getQuestBadgeCollectionAddress } from "@/lib/nft-badges";
import { QUEST_BADGE_FACTORY_ADDRESS, QUEST_BADGE_FACTORY_ABI } from "@/config/contracts";
import { L2, addChainToWallet } from "@/lib/l2-chain";
import { Button } from "@/components/ui/button";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { WorkTokenIcon } from "@/components/work-token-icon";
import { CampaignRequirementsCard } from "@/components/chainhub/campaign-requirements-card";
import { evaluateCampaignRequirements, assertCampaignRequirements } from "@/lib/chainhub-requirements.functions";

export const Route = createFileRoute("/chainhub/$campaignId")({
  head: ({ params }) => ({
    meta: [
      { title: `Quest Details · ChainHub | WORK CHAIN` },
      { name: "description", content: `ChainHub quest ${params.campaignId}` },
    ],
  }),
  errorComponent: ({ error }) => (
    <ResponsiveLayout>
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-display font-black text-2xl">Something went wrong</h1>
        <p className="mt-2 text-muted-foreground">{error.message}</p>
      </div>
    </ResponsiveLayout>
  ),
  notFoundComponent: () => (
    <ResponsiveLayout>
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="font-display font-black text-2xl">Quest not found</h1>
        <Link to="/chainhub" className="mt-4 inline-block text-primary underline">Back to ChainHub</Link>
      </div>
    </ResponsiveLayout>
  ),
  component: QuestDetailView,
});

function QuestDetailView() {
  const { campaignId } = Route.useParams();
  const { address, chainId } = useAccount();
  const { role } = useChainhubRole();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const qc = useQueryClient();

  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [proofText, setProofText] = useState("");
  const [claiming, setClaiming] = useState<string | null>(null);
  const [verifyingTask, setVerifyingTask] = useState<string | null>(null);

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

  const { data: badgeCollectionAddress } = useQuery({
    queryKey: ["questBadgeCollection", campaignId],
    queryFn: () => getQuestBadgeCollectionAddress(campaignId),
    staleTime: 30_000,
  });

  // Query live requirement eligibility for this user and campaign
  const { data: eligibilityReport, isLoading: loadingEligibility } = useQuery({
    queryKey: ["chainhub", "requirements", campaignId, address],
    queryFn: async () => {
      if (!address) return null;
      try {
        return await evaluateCampaignRequirements({ data: { userAddress: address, campaignId } });
      } catch (err) {
        console.warn("Could not evaluate requirements:", err);
        return null;
      }
    },
    enabled: !!address && !!campaignId,
  });

  const isOwner = !!(campaign && address && campaign.owner_address === address.toLowerCase());
  const isEligible = eligibilityReport ? eligibilityReport.isEligible : true;

  const submit = useMutation({
    mutationFn: async (taskId: string) => {
      if (!address) throw new Error("Connect wallet first");
      
      // Authoritative server check
      await assertCampaignRequirements({ data: { userAddress: address, campaignId, taskId } });

      await submitTask({
        task_id: taskId,
        campaign_id: campaignId,
        submitter_address: address,
        proof_url: proofUrl || undefined,
        proof_text: proofText || undefined,
      });
    },
    onSuccess: () => {
      toast.success("Submission sent for review!");
      setOpenTaskId(null); setProofUrl(""); setProofText("");
      qc.invalidateQueries({ queryKey: ["chainhub", "submissions", campaignId] });
      qc.invalidateQueries({ queryKey: ["chainhub", "my-submissions"] });
      qc.invalidateQueries({ queryKey: ["chainhub", "requirements", campaignId, address] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleAutoVerify = async (t: ChainhubTask) => {
    if (!address) return toast.error("Connect your wallet first.");
    
    // Check eligibility
    if (!isEligible) {
      return toast.error("You must satisfy all campaign eligibility requirements before completing tasks.");
    }

    setVerifyingTask(t.id);
    try {
      // Authoritative server check
      await assertCampaignRequirements({ data: { userAddress: address, campaignId, taskId: t.id } });

      const result = await verifyTaskAutomated({
        task: t,
        campaignId,
        submitterAddress: address,
        proofUrl,
        proofText,
      });
      if (result.verified) {
        toast.success(result.message);
        qc.invalidateQueries({ queryKey: ["chainhub", "submissions", campaignId] });
        qc.invalidateQueries({ queryKey: ["chainhub", "my-submissions"] });
        qc.invalidateQueries({ queryKey: ["chainhub", "requirements", campaignId, address] });
        setOpenTaskId(null); setProofUrl(""); setProofText("");
      } else {
        toast.error(result.message);
      }
    } catch (err: any) {
      toast.error(err?.message || "Verification check failed");
    } finally {
      setVerifyingTask(null);
    }
  };

  const review = useMutation({
    mutationFn: async (input: { id: string; status: "approved" | "rejected" }) => {
      if (!address) throw new Error("Connect wallet");
      await reviewSubmission({ ...input, reviewer_address: address });
    },
    onSuccess: () => {
      toast.success("Submission status updated");
      qc.invalidateQueries({ queryKey: ["chainhub", "submissions", campaignId] });
      qc.invalidateQueries({ queryKey: ["chainhub", "requirements", campaignId, address] });
    },
  });

  // Simultaneous Claim Flow (WORK Tokens + Quest NFT Badge Collection)
  const handleClaimDualRewards = async (taskId: string, rewardAmount: number) => {
    if (!address) return toast.error("Connect wallet first");
    
    // Server-enforced eligibility check
    try {
      await assertCampaignRequirements({ data: { userAddress: address, campaignId, taskId } });
    } catch (err: any) {
      return toast.error(err.message || "You are not eligible to claim rewards for this campaign.");
    }

    // Abstract Staking Engine: Check live WORK holdings vs customizable threshold
    try {
      const status = await getUserAbstractStakingStatus(address);
      if (!status.perks.canClaimChainhub) {
        return toast.error(`Abstract Staking Requirement: Hold/stake at least ${status.thresholds.stake_chainhub_threshold} WORK tokens on WorkChain L2 to claim quest rewards! (Current holdings: ${status.totalWorkHeld.toFixed(1)} WORK)`);
      }
    } catch {
      // fallback
    }

    setClaiming(taskId);
    try {
      // Ensure L2 Chain (Chain ID 1114)
      if (chainId !== L2.chainId) {
        try {
          await switchChainAsync({ chainId: L2.chainId });
        } catch {
          await addChainToWallet();
        }
      }

      // Step 1: Claim WORK testnet tokens via DistributionContract (paying gas in native WORK)
      toast.info("Step 1/2: Claiming WORK tokens from Distribution Contract...");
      await claimCampaignReward({
        campaignId: 1,
        participantAddress: address,
        rewardAmountCgt: rewardAmount || 250,
      });
      toast.success(`Step 1 Complete: Received ${rewardAmount || 250} WORK Tokens!`);

      // Step 2: Mint NFT Badge via QuestBadgeFactory on-chain (paying gas in native WORK)
      toast.info("Step 2/2: Minting Quest NFT Badge on-chain (Paying native WORK gas)...");
      const bytesId = stringToBytes32(campaignId);
      const metadataURI = generateQuestBadgeMetadata(campaign?.title || "Quest", "Pioneer Badge");

      // Auto-deploy badge collection if not yet created on-chain for this quest
      const currentBadgeAddress = await getQuestBadgeCollectionAddress(campaignId);
      if (!currentBadgeAddress) {
        toast.info("Provisioning Quest NFT Badge collection on WorkChain L2...");
        const badgeName = `${campaign?.title?.slice(0, 24) || "WorkChain"} Badge`;
        const badgeSymbol = "WBDG";
        const deployTx = await writeContractAsync({
          address: QUEST_BADGE_FACTORY_ADDRESS as `0x${string}`,
          abi: QUEST_BADGE_FACTORY_ABI,
          functionName: "createBadgeCollection",
          args: [bytesId, badgeName, badgeSymbol, metadataURI],
          chainId: L2.chainId,
        });
        toast.success(`NFT Collection provisioned! Tx: ${deployTx.slice(0, 10)}...`);
        qc.invalidateQueries({ queryKey: ["questBadgeCollection", campaignId] });
      }

      const nftTxHash = await writeContractAsync({
        address: QUEST_BADGE_FACTORY_ADDRESS as `0x${string}`,
        abi: QUEST_BADGE_FACTORY_ABI,
        functionName: "mintQuestBadge",
        args: [bytesId, address as `0x${string}`, metadataURI],
        chainId: L2.chainId,
      });

      toast.success(`Step 2 Complete! Quest NFT Badge minted on-chain! Tx: ${nftTxHash.slice(0, 10)}...`);
      qc.invalidateQueries({ queryKey: ["chainhub", "submissions", campaignId] });
      qc.invalidateQueries({ queryKey: ["chainhub", "requirements", campaignId, address] });
      qc.invalidateQueries({ queryKey: ["questBadgeCollection", campaignId] });
    } catch (err: any) {
      toast.error(err?.shortMessage || err?.message || "Failed to complete dual reward claim");
    } finally {
      setClaiming(null);
    }
  };

  if (isLoading || !campaign) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-4xl px-6 py-20">
          <div className="h-8 w-64 bg-muted animate-pulse rounded" />
        </div>
      </ResponsiveLayout>
    );
  }

  const mySubs = submissions.filter((s) => address && s.submitter_address === address.toLowerCase());

  return (
    <ResponsiveLayout>
      <div className="min-h-screen bg-slate-50/50 dark:bg-[#0B0F17] text-foreground py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-6">
          
          <Link to="/chainhub" className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary transition">
            <ArrowLeft className="h-4 w-4" /> Back to Quests
          </Link>

          {/* Quest Banner Header */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] p-6 md:p-8 space-y-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                  {CATEGORY_LABEL[campaign.category]}
                </span>
                <h1 className="text-3xl md:text-4xl font-black font-display text-foreground uppercase tracking-tight mt-2">
                  {campaign.title}
                </h1>
              </div>

              <div className="px-5 py-3 rounded-xl bg-slate-50 dark:bg-card/60 border border-slate-200 dark:border-border/60 text-center shrink-0 flex items-center gap-3">
                <WorkTokenIcon className="h-8 w-8" />
                <div className="text-left">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground">Reward Pool</div>
                  <div className="text-xl font-black text-foreground">{campaign.reward_summary || "1,000 WORK"}</div>
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {campaign.description}
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-slate-100 dark:border-border/40 text-xs">
              <div>
                <div className="text-[10px] uppercase font-bold text-muted-foreground">Total Tasks</div>
                <div className="text-base font-black text-foreground">{tasks.length}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-muted-foreground">Participants</div>
                <div className="text-base font-black text-foreground">{campaign.participant_count || 12}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-muted-foreground">NFT Badge Collection</div>
                {badgeCollectionAddress ? (
                  <a
                    href={`https://explorer.workchain.website/address/${badgeCollectionAddress}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-base font-black text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                    title="View verified QuestNFTBadge contract on WorkChain Explorer"
                  >
                    QuestNFTBadge <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <div className="text-base font-black text-emerald-600 dark:text-emerald-400">QuestBadgeFactory</div>
                )}
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold text-muted-foreground">Gas Settlement</div>
                <div className="text-base font-black text-primary">Native WORK Token</div>
              </div>
            </div>
          </div>

          {/* Campaign Eligibility & Gating Requirements Card */}
          {address && (
            <CampaignRequirementsCard
              report={eligibilityReport}
              isLoading={loadingEligibility}
            />
          )}

          {/* Tasks List */}
          <div className="space-y-4">
            <h2 className="text-xl font-black font-display text-foreground uppercase tracking-wide flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" /> Quest Tasks &amp; Objectives ({tasks.length})
            </h2>

            {tasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-border/60 p-10 text-center bg-white dark:bg-card/20 text-sm text-muted-foreground">
                No individual task steps defined yet for this quest.
              </div>
            ) : (
              <div className="space-y-4">
                {tasks.map((t, idx) => {
                  const already = mySubs.find((s) => s.task_id === t.id);
                  const isOpen = openTaskId === t.id;
                  const isApproved = already?.status === "approved";

                  return (
                    <div key={t.id} className="rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] p-6 space-y-4 shadow-sm">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap text-xs">
                            <span className="font-mono text-muted-foreground font-bold">Step #{idx + 1}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-muted/40 text-[10px] font-bold uppercase">{CONTRIBUTION_LABEL[t.contribution_type] || t.contribution_type}</span>
                            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold flex items-center gap-1">
                              <WorkTokenIcon className="h-3.5 w-3.5" /> {t.reward_amount || 250} WORK + NFT Badge
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-foreground">{t.title}</h3>
                          <p className="text-xs text-muted-foreground">{t.description}</p>
                        </div>

                        <div className="shrink-0 flex items-center gap-2">
                          {already ? (
                            <div className="flex items-center gap-2">
                              <SubmissionBadge status={already.status} />
                              {isApproved && (
                                <Button
                                  onClick={() => handleClaimDualRewards(t.id, t.reward_amount || 250)}
                                  disabled={claiming === t.id || !isEligible}
                                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md disabled:opacity-50"
                                >
                                  {claiming === t.id ? (
                                    <><RefreshCw className="h-3.5 w-3.5 animate-spin mr-1" /> Claiming Dual Reward...</>
                                  ) : (
                                    <><Award className="h-3.5 w-3.5 mr-1" /> Claim WORK Token + NFT Badge</>
                                  )}
                                </Button>
                              )}
                            </div>
                          ) : !address ? (
                            <UserConnectButton />
                          ) : (
                            <div className="flex items-center gap-2">
                              {/* 1-Click Auto Verify Button */}
                              <Button
                                onClick={() => handleAutoVerify(t)}
                                disabled={verifyingTask === t.id || !isEligible}
                                title={!isEligible ? "Complete missing requirements above" : undefined}
                                className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-sm disabled:opacity-50"
                              >
                                {verifyingTask === t.id ? (
                                  <><RefreshCw className="h-3.5 w-3.5 animate-spin mr-1" /> Checking...</>
                                ) : !isEligible ? (
                                  <><Lock className="h-3.5 w-3.5 mr-1" /> Locked</>
                                ) : (
                                  <><Zap className="h-3.5 w-3.5 mr-1" /> Auto Verify &amp; Complete</>
                                )}
                              </Button>

                              <Button
                                onClick={() => setOpenTaskId(isOpen ? null : t.id)}
                                variant="outline"
                                disabled={!isEligible}
                                className="px-3 py-2 rounded-xl font-bold text-xs disabled:opacity-50"
                              >
                                <Upload className="h-3.5 w-3.5 mr-1" /> {isOpen ? "Cancel" : "Manual Proof"}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Manual Submission Input Form */}
                      {isOpen && (
                        <div className="pt-4 border-t border-slate-100 dark:border-border/40 space-y-3">
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground">Proof URL (Tx hash, tweet, github PR, or link)</label>
                            <input
                              type="url"
                              value={proofUrl}
                              onChange={(e) => setProofUrl(e.target.value)}
                              placeholder="https://explorer.workchain.website/tx/0x... or https://x.com/..."
                              className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-border/60 bg-slate-50 dark:bg-[#0A0D12] text-xs outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold uppercase text-muted-foreground">Notes / Details (Optional)</label>
                            <textarea
                              value={proofText}
                              onChange={(e) => setProofText(e.target.value)}
                              rows={2}
                              placeholder="Add any extra notes or confirmation details..."
                              className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-border/60 bg-slate-50 dark:bg-[#0A0D12] text-xs outline-none focus:border-primary"
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleAutoVerify(t)}
                              disabled={verifyingTask === t.id || !isEligible}
                              className="flex-1 rounded-xl bg-primary text-primary-foreground font-bold text-xs py-2.5"
                            >
                              {verifyingTask === t.id ? "Verifying..." : "Verify & Complete Task"}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Admin Review Queue */}
          {(isOwner || role === "organisation") && (
            <div className="pt-6 space-y-4">
              <h2 className="text-lg font-black text-foreground uppercase tracking-wide flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-500" /> Review Submissions Queue ({submissions.length})
              </h2>

              {submissions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-border/60 p-8 text-center text-xs text-muted-foreground">
                  No submissions pending review for this quest.
                </div>
              ) : (
                <div className="space-y-3">
                  {submissions.map((s) => (
                    <div key={s.id} className="rounded-2xl border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121620] p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs shadow-sm">
                      <div className="space-y-1">
                        <div className="font-mono text-muted-foreground font-bold">Submitter: {s.submitter_address}</div>
                        {s.proof_url && (
                          <a href={s.proof_url} target="_blank" rel="noreferrer" className="text-primary underline font-mono block">
                            {s.proof_url}
                          </a>
                        )}
                        {s.proof_text && <p className="text-foreground">{s.proof_text}</p>}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <SubmissionBadge status={s.status} />
                        {s.status === "pending" && (
                          <>
                            <Button
                              onClick={() => review.mutate({ id: s.id, status: "approved" })}
                              size="sm"
                              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px]"
                            >
                              Approve
                            </Button>
                            <Button
                              onClick={() => review.mutate({ id: s.id, status: "rejected" })}
                              size="sm"
                              variant="destructive"
                              className="rounded-lg font-bold text-[10px]"
                            >
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </ResponsiveLayout>
  );
}

function SubmissionBadge({ status }: { status: "pending" | "approved" | "rejected" }) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold uppercase">
        <CheckCircle2 className="h-3 w-3" /> Approved
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-destructive/10 text-destructive border border-destructive/20 text-[10px] font-bold uppercase">
        <XCircle className="h-3 w-3" /> Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] font-bold uppercase">
      <Clock className="h-3 w-3" /> Pending Review
    </span>
  );
}
