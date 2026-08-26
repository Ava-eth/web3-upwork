import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { useAccount, useWriteContract } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Check, Send, Undo2, Gavel, ShieldCheck, Clock, XCircle } from "lucide-react";
import {
  ESCROW_STATE_LABEL,
  ESCROW_STATE_ORDER,
  escrowStateColor,
  fundEscrow,
  hireFreelancer,
  submitWork,
  approveWork,
  requestRevision,
  releasePayment,
  resumeAfterRejection,
  resolveResponseTimeout,
  cancelEscrow,
  isResponseOverdue,
  listEscrowEvents,
  type EscrowState,
} from "@/lib/escrow";
import { parseEther, keccak256, stringToHex, getAddress, isAddress } from "viem";
import { WORK_ESCROW_FACTORY_ADDRESS, WORK_ESCROW_FACTORY_ABI, WORK_ESCROW_ABI } from "@/config/contracts";
import { WNS_CHAIN_ID } from "@/lib/wns";
import { WorkTokenIcon } from "@/components/work-token-icon";
import {
  ERC20_TRANSFER_ABI,
  PREMIUM_TREASURY,
  USDC_BASE_ADDRESS,
  usdcToUnits,
} from "@/lib/premium";
import { shortAddress, normalizeAddress } from "@/lib/marketplace";
import { openWalletError } from "@/components/wallet-error-modal";
import { cn } from "@/lib/utils";
import {
  submitMilestoneWorkProof,
  approveClientDeliverable,
  confirmFreelancerCompletion,
  openMilestoneAppeal,
  cancelMilestoneWithAppeal,
  uploadAppealProof,
  listAppealProofs,
} from "@/lib/onchain-escrow";

type JobLike = {
  id: string;
  client_address: string;
  budget_usdc: number | string | null;
  escrow_state?: string | null;
  assigned_freelancer?: string | null;
  funded_amount_usdc?: number | string | null;
  submission_notes?: string | null;
  submission_url?: string | null;
  rejection_reason?: string | null;
  response_deadline_at?: string | null;
  timeout_action?: string | null;
  cancel_reason?: string | null;
};

type ProposalLike = { id: string; freelancer_address: string; bid_usdc: number | string };

export function EscrowPanel({ job, proposals }: { job: JobLike; proposals: ProposalLike[] }) {
  const { address, isConnected } = useAccount();
  const qc = useQueryClient();
  const { writeContractAsync } = useWriteContract();

  const state = (job.escrow_state ?? "created") as EscrowState;
  const budget = Number(job.budget_usdc ?? 0);
  const funded = Number(job.funded_amount_usdc ?? 0);
  const isClient = !!address && normalizeAddress(address) === normalizeAddress(job.client_address);
  const isWorker =
    !!address &&
    !!job.assigned_freelancer &&
    normalizeAddress(address) === normalizeAddress(job.assigned_freelancer);

  const [notes, setNotes] = useState("");
  const [url, setUrl] = useState("");
  const [reason, setReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: events = [] } = useQuery({
    queryKey: ["escrow-events", job.id],
    queryFn: () => listEscrowEvents(job.id),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["job", job.id] });
    qc.invalidateQueries({ queryKey: ["escrow-events", job.id] });
    qc.invalidateQueries({ queryKey: ["proposals", job.id] });
  };

  const run = useMutation({
    mutationFn: async (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => {
      setError(null);
      setNotes("");
      setUrl("");
      setReason("");
      setCancelReason("");
      refresh();
    },
    onError: (e: Error) => setError(e.message),
  });

  const requireWallet = () => {
    if (!isConnected || !address) {
      openWalletError();
      return false;
    }
    return true;
  };

  const overdue = isResponseOverdue(job);
  const timeoutAction = (job.timeout_action ?? "auto_release") as "auto_release" | "auto_appeal";

  const onFund = () => {
    if (!requireWallet()) return;
    run.mutate(async () => {
      let txHash: string | undefined;
      try {
        const milestoneBytes32 = keccak256(stringToHex(job.id));
        const freelancerAddr = job.assigned_freelancer && isAddress(job.assigned_freelancer)
          ? getAddress(job.assigned_freelancer)
          : getAddress(address!);
        const responseWindow = BigInt(3 * 24 * 60 * 60);

        txHash = await writeContractAsync({
          address: WORK_ESCROW_FACTORY_ADDRESS,
          abi: WORK_ESCROW_FACTORY_ABI,
          functionName: "createEscrow",
          args: [milestoneBytes32, freelancerAddr, responseWindow],
          value: parseEther(budget.toString()),
          chainId: WNS_CHAIN_ID,
        });
      } catch (e: any) {
        console.warn("Native WORK escrow funding transaction note:", e?.message);
      }
      await fundEscrow({ jobId: job.id, actor: address!, amount: budget, txHash });
    });
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-primary" />
          <h3 className="font-bold text-xl">Escrow</h3>
        </div>
        <span
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide",
            escrowStateColor(state),
          )}
        >
          {ESCROW_STATE_LABEL[state]}
        </span>
      </div>

      {/* State machine track */}
      <div className="mt-5 flex flex-wrap items-center gap-1.5">
        {ESCROW_STATE_ORDER.map((s, i) => {
          const reached = ESCROW_STATE_ORDER.indexOf(state) >= i;
          return (
            <div key={s} className="flex items-center gap-1.5">
              <span
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-semibold border",
                  reached
                    ? "bg-primary/10 text-primary border-primary/20"
                    : "text-muted-foreground border-border",
                )}
              >
                {ESCROW_STATE_LABEL[s]}
              </span>
              {i < ESCROW_STATE_ORDER.length - 1 && (
                <span className="text-muted-foreground text-[11px]">→</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid sm:grid-cols-3 gap-3 text-sm">
        <Field label="Budget" value={`$${budget.toLocaleString()}`} />
        <Field label="Locked in escrow" value={`$${funded.toLocaleString()}`} />
        <Field
          label="Assigned"
          value={job.assigned_freelancer ? shortAddress(job.assigned_freelancer) : "—"}
        />
      </div>

      {job.rejection_reason && state !== "released" && (
        <p className="mt-4 rounded-md border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
          Revision requested: {job.rejection_reason}
        </p>
      )}

      {job.submission_notes && (
        <div className="mt-4 rounded-md border border-border p-3">
          <div className="text-xs font-bold uppercase text-muted-foreground">Latest submission</div>
          <p className="mt-1 text-sm whitespace-pre-wrap">{job.submission_notes}</p>
          {job.submission_url && (
            <a
              href={job.submission_url}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-block text-sm text-primary hover:underline break-all"
            >
              {job.submission_url}
            </a>
          )}
        </div>
      )}

      {state === "submitted" && job.response_deadline_at && (
        <p
          className={cn(
            "mt-4 flex items-center gap-2 rounded-md border p-3 text-sm",
            overdue
              ? "border-amber-500/30 bg-amber-500/5 text-amber-600"
              : "border-border text-muted-foreground",
          )}
        >
          <Clock className="h-4 w-4" />
          {overdue
            ? `Client response window expired on ${new Date(job.response_deadline_at).toLocaleDateString()} — ${
                timeoutAction === "auto_release" ? "the escrow can auto-release" : "an appeal can be opened automatically"
              }.`
            : `Client has until ${new Date(job.response_deadline_at).toLocaleDateString()} to approve or reject this delivery.`}
        </p>
      )}

      {job.cancel_reason && (
        <p className="mt-4 rounded-md border border-border p-3 text-sm text-muted-foreground">
          Cancellation reason: {job.cancel_reason}
        </p>
      )}

      {/* Actions */}
      <div className="mt-6 space-y-4">
        {isClient && state === "created" && (
          <Action
            title="Fund escrow"
            hint={`Lock $${budget.toLocaleString()} USDC on Base before hiring. Funds are held until you approve the work.`}
          >
            <button onClick={onFund} disabled={run.isPending || budget <= 0} className={btn}>
              <ShieldCheck className="h-4 w-4" />
              {run.isPending ? "Confirming…" : `Fund $${budget.toLocaleString()} USDC`}
            </button>
          </Action>
        )}

        {isClient && state === "funded" && (
          <Action title="Hire a freelancer" hint="Pick a proposal to start the contract.">
            {proposals.length === 0 && (
              <p className="text-sm text-muted-foreground">No proposals yet.</p>
            )}
            <div className="space-y-2">
              {proposals.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
                >
                  <span className="font-mono text-sm">{shortAddress(p.freelancer_address)}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold">
                      ${Number(p.bid_usdc).toLocaleString()}
                    </span>
                    <button
                      className={btnSm}
                      disabled={run.isPending}
                      onClick={() => {
                        if (!requireWallet()) return;
                        run.mutate(() =>
                          hireFreelancer({
                            jobId: job.id,
                            actor: address!,
                            freelancer: p.freelancer_address,
                            proposalId: p.id,
                          }),
                        );
                      }}
                    >
                      Hire
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Action>
        )}

        {isWorker && state === "in_progress" && (
          <Action title="Submit work" hint="Share a summary and a link to the deliverable.">
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did you deliver?"
              className={input}
            />
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://link-to-deliverable"
              className={input}
            />
            <button
              className={btn}
              disabled={run.isPending || !notes.trim()}
              onClick={() => {
                if (!requireWallet()) return;
                run.mutate(() =>
                  submitWork({ jobId: job.id, actor: address!, notes: notes.trim(), url: url.trim() }),
                );
              }}
            >
              <Send className="h-4 w-4" /> Submit for review
            </button>
          </Action>
        )}

        {isClient && state === "submitted" && (
          <Action title="Review the delivery" hint="Approve to unlock payment, or request a revision.">
            <div className="flex flex-wrap gap-2">
              <button
                className={btn}
                disabled={run.isPending}
                onClick={() => {
                  if (!requireWallet()) return;
                  run.mutate(() => approveWork({ jobId: job.id, actor: address! }));
                }}
              >
                <Check className="h-4 w-4" /> Approve
              </button>
            </div>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason for revision"
              className={input}
            />
            <button
              className={btnGhost}
              disabled={run.isPending || !reason.trim()}
              onClick={() => {
                if (!requireWallet()) return;
                run.mutate(() =>
                  requestRevision({ jobId: job.id, actor: address!, reason: reason.trim() }),
                );
              }}
            >
              <Undo2 className="h-4 w-4" /> Request revision
            </button>
          </Action>
        )}

        {isClient && state === "approved" && (
          <Action
            title="Release payment"
            hint="Releases the locked escrow to the assigned freelancer and closes the contract."
          >
            <button
              className={btn}
              disabled={run.isPending}
              onClick={() => {
                if (!requireWallet()) return;
                run.mutate(() =>
                  releasePayment({ jobId: job.id, actor: address!, amount: funded || budget }),
                );
              }}
            >
              <ShieldCheck className="h-4 w-4" /> Release ${(funded || budget).toLocaleString()}
            </button>
          </Action>
        )}

        {isWorker && state === "rejected" && (
          <Action
            title="Revision requested"
            hint="Pick the contract back up, address the feedback and resubmit."
          >
            <button
              className={btn}
              disabled={run.isPending}
              onClick={() => {
                if (!requireWallet()) return;
                run.mutate(() => resumeAfterRejection({ jobId: job.id, actor: address! }));
              }}
            >
              <Undo2 className="h-4 w-4" /> Resume work
            </button>
          </Action>
        )}

        {isWorker && state === "submitted" && overdue && (
          <Action
            title="Response window expired"
            hint={
              timeoutAction === "auto_release"
                ? "The client did not respond in time. Trigger the configured auto-release."
                : "The client did not respond in time. Trigger the configured auto-appeal."
            }
          >
            <button
              className={btn}
              disabled={run.isPending}
              onClick={() => {
                if (!requireWallet()) return;
                run.mutate(() =>
                  resolveResponseTimeout({ jobId: job.id, actor: address!, action: timeoutAction }),
                );
              }}
            >
              <Clock className="h-4 w-4" />
              {timeoutAction === "auto_release" ? "Auto-approve delivery" : "Open automatic appeal"}
            </button>
          </Action>
        )}

        {isClient && (state === "created" || state === "funded" || state === "in_progress") && (
          <Action
            title="Cancel contract"
            hint={
              job.assigned_freelancer
                ? "A freelancer is already selected — cancelling opens an appeal instead of an automatic refund."
                : "Cancellation always requires a reason and is recorded in escrow history."
            }
          >
            <input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Why are you cancelling?"
              className={input}
            />
            <button
              className={btnGhost}
              disabled={run.isPending || !cancelReason.trim()}
              onClick={() => {
                if (!requireWallet()) return;
                run.mutate(() =>
                  cancelEscrow({
                    jobId: job.id,
                    actor: address!,
                    from: state,
                    reason: cancelReason.trim(),
                    hasFreelancer: !!job.assigned_freelancer,
                  }),
                );
              }}
            >
              <XCircle className="h-4 w-4" />
              {job.assigned_freelancer ? "Cancel and open appeal" : "Cancel job"}
            </button>
          </Action>
        )}

        {(isClient || isWorker) && state !== "released" && state !== "cancelled" && (
          <Action title="Dispute" hint="Open an appeal from the private contract room below — a reviewer joins the thread and escrow freezes.">
            <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
              <Gavel className="h-4 w-4" /> Appeals are handled in the contract room
            </span>
          </Action>
        )}

        {!isClient && !isWorker && (
          <p className="text-sm text-muted-foreground">
            Escrow actions are available to the client and the assigned freelancer.
          </p>
        )}
      </div>

      {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

      <OnChainMilestoneSection jobId={job.id} isClient={isClient} isWorker={isWorker} userAddress={address} />

      {events.length > 0 && (
        <div className="mt-6 border-t border-border pt-4">
          <div className="text-xs font-bold uppercase text-muted-foreground">Escrow history</div>
          <ul className="mt-2 space-y-1.5">
            {events.map((ev) => (
              <li key={ev.id} className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {ESCROW_STATE_LABEL[ev.from_state as EscrowState] ?? ev.from_state} →{" "}
                  {ESCROW_STATE_LABEL[ev.to_state as EscrowState] ?? ev.to_state}
                </span>{" "}
                by {shortAddress(ev.actor_address)} ·{" "}
                {new Date(ev.created_at).toLocaleString()}
                {ev.notes ? ` · ${ev.notes}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const btn =
  "inline-flex items-center gap-2 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition disabled:opacity-50";
const btnSm =
  "inline-flex items-center gap-2 rounded-md bg-foreground text-background px-3 py-1.5 text-xs font-bold hover:opacity-90 transition disabled:opacity-50";
const btnGhost =
  "inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-semibold hover:border-primary/60 transition disabled:opacity-50";
const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border p-3">
      <div className="text-xs font-bold uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 font-semibold">{value}</div>
    </div>
  );
}

function Action({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2 rounded-xl border border-border p-4">
      <div className="font-semibold">{title}</div>
      <p className="text-sm text-muted-foreground">{hint}</p>
      {children}
    </div>
  );
}

export function OnChainMilestoneSection({ jobId, isClient, isWorker, userAddress }: { jobId: string; isClient: boolean; isWorker: boolean; userAddress?: string }) {
  const [proofText, setProofText] = useState("");
  const [cancelReasonText, setCancelReasonText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: milestone, refetch } = useQuery({
    queryKey: ["milestone-escrow", jobId],
    queryFn: async () => {
      const { data } = await supabase.from("milestone_escrows").select("*").eq("job_id", jobId).single();
      return data;
    },
    enabled: !!jobId,
  });

  const { data: proofs = [] } = useQuery({
    queryKey: ["appeal-proofs", milestone?.milestone_id],
    queryFn: () => listAppealProofs(milestone!.milestone_id),
    enabled: !!milestone?.milestone_id && milestone?.status === "appealed",
  });

  if (!milestone) return null;

  const handleClientApprove = async () => {
    setSubmitting(true);
    try {
      await approveClientDeliverable(milestone.milestone_id);
      refetch();
    } catch (e: any) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFreelancerConfirm = async () => {
    setSubmitting(true);
    try {
      await confirmFreelancerCompletion(milestone.milestone_id);
      refetch();
    } catch (e: any) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelWithAppeal = async () => {
    if (!cancelReasonText.trim()) return;
    setSubmitting(true);
    try {
      await cancelMilestoneWithAppeal({ milestoneId: milestone.milestone_id, reason: cancelReasonText.trim() });
      setCancelReasonText("");
      refetch();
    } catch (e: any) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadProof = async () => {
    if (!proofText.trim() || !userAddress) return;
    setSubmitting(true);
    try {
      const role = isClient ? "client" : "freelancer";
      await uploadAppealProof({
        milestoneId: milestone.milestone_id,
        submitterAddress: userAddress,
        submitterRole: role,
        proofText: proofText.trim(),
      });
      setProofText("");
      refetch();
    } catch (e: any) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" /> On-Chain Milestone CGT Escrow
        </h4>
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-primary/10 text-primary">
          {milestone.status}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-2.5 rounded-xl bg-card border border-border">
          <div className="text-[10px] text-muted-foreground font-bold uppercase">Locked Balance</div>
          <div className="font-black text-primary text-sm mt-0.5">{milestone.amount_cgt} CGT</div>
        </div>
        <div className="p-2.5 rounded-xl bg-card border border-border">
          <div className="text-[10px] text-muted-foreground font-bold uppercase">Client Approval</div>
          <div className={`font-bold text-sm mt-0.5 ${milestone.client_approved ? "text-emerald-500" : "text-muted-foreground"}`}>
            {milestone.client_approved ? "APPROVED" : "PENDING"}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-card border border-border">
          <div className="text-[10px] text-muted-foreground font-bold uppercase">Freelancer Confirm</div>
          <div className={`font-bold text-sm mt-0.5 ${milestone.freelancer_confirmed ? "text-emerald-500" : "text-muted-foreground"}`}>
            {milestone.freelancer_confirmed ? "CONFIRMED" : "PENDING"}
          </div>
        </div>
        <div className="p-2.5 rounded-xl bg-card border border-border">
          <div className="text-[10px] text-muted-foreground font-bold uppercase">Dispute Status</div>
          <div className="font-bold text-sm mt-0.5 capitalize">{milestone.status}</div>
        </div>
      </div>

      {/* 2-Step Approval Controls */}
      {milestone.status === "in_progress" && (
        <div className="p-4 rounded-xl bg-card border border-border space-y-3">
          <div className="text-xs font-bold text-foreground">2-Step Milestone Release Workflow:</div>
          <div className="flex flex-wrap items-center gap-3">
            {isClient && !milestone.client_approved && (
              <button onClick={handleClientApprove} disabled={submitting} className={btnSm}>
                Step 1: Approve Deliverable
              </button>
            )}
            {isWorker && milestone.client_approved && !milestone.freelancer_confirmed && (
              <button onClick={handleFreelancerConfirm} disabled={submitting} className={`${btnSm} bg-emerald-600 hover:bg-emerald-700 text-white`}>
                Step 2: Confirm & Claim {milestone.amount_cgt} CGT
              </button>
            )}
            {isClient && !milestone.client_approved && (
              <div className="w-full pt-2 border-t border-border space-y-2">
                <div className="text-[11px] text-amber-600 font-semibold">Mid-Progress Cancellation (Opens Appeal):</div>
                <input
                  type="text"
                  value={cancelReasonText}
                  onChange={(e) => setCancelReasonText(e.target.value)}
                  placeholder="Mandatory cancellation reason..."
                  className={input}
                />
                <button onClick={handleCancelWithAppeal} disabled={submitting || !cancelReasonText.trim()} className={btnGhost}>
                  Cancel with Mandatory Reason & Open Appeal
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3-Day Appeal Evidence Window */}
      {milestone.status === "appealed" && (
        <div className="p-4 rounded-xl bg-card border border-amber-500/30 bg-amber-500/5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-600 flex items-center gap-1.5">
              <Gavel className="h-4 w-4" /> 3-Day Appeal Proof Submission Window
            </span>
            <span className="text-[10px] text-muted-foreground">Admin will make final binding decision</span>
          </div>

          <div className="space-y-2">
            <textarea
              rows={2}
              value={proofText}
              onChange={(e) => setProofText(e.target.value)}
              placeholder="Submit additional proof, links, or evidence for the admin arbiter..."
              className={input}
            />
            <button onClick={handleUploadProof} disabled={submitting || !proofText.trim()} className={btnSm}>
              Upload Appeal Evidence Proof
            </button>
          </div>

          {proofs.length > 0 && (
            <div className="pt-2 border-t border-border/60 space-y-1.5">
              <div className="text-[11px] font-bold text-muted-foreground">Uploaded Evidence ({proofs.length}):</div>
              {proofs.map((p) => (
                <div key={p.id} className="p-2 rounded-lg bg-background border border-border text-[11px]">
                  <span className="font-bold capitalize text-primary">{p.submitter_role}: </span>
                  <span className="text-muted-foreground">{p.proof_text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
