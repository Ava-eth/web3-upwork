import { supabase } from "@/integrations/supabase/client";

export type EscrowState =
  | "created"
  | "funded"
  | "in_progress"
  | "submitted"
  | "rejected"
  | "approved"
  | "released"
  | "timed_out"
  | "disputed"
  | "cancelled";

export type EscrowEvent = {
  id: string;
  job_id: string;
  from_state: string;
  to_state: string;
  actor_address: string;
  amount_usdc: number | null;
  tx_hash: string | null;
  notes: string | null;
  created_at: string;
};

export const ESCROW_STATE_LABEL: Record<EscrowState, string> = {
  created: "Created",
  funded: "Funded",
  in_progress: "In progress",
  submitted: "Submitted",
  rejected: "Revision requested",
  approved: "Approved",
  released: "Released",
  timed_out: "Timed out",
  disputed: "In appeal",
  cancelled: "Cancelled",
};

export const ESCROW_STATE_ORDER: EscrowState[] = [
  "created",
  "funded",
  "in_progress",
  "submitted",
  "approved",
  "released",
];

export function escrowStateColor(state: EscrowState): string {
  switch (state) {
    case "released":
    case "approved":
      return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20";
    case "submitted":
    case "in_progress":
      return "bg-sky-500/10 text-sky-500 border-sky-500/20";
    case "funded":
      return "bg-primary/10 text-primary border-primary/20";
    case "rejected":
    case "timed_out":
      return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    case "disputed":
      return "bg-destructive/10 text-destructive border-destructive/20";
    case "cancelled":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

async function logEvent(input: {
  job_id: string;
  from_state: string;
  to_state: string;
  actor_address: string;
  amount_usdc?: number | null;
  tx_hash?: string | null;
  notes?: string | null;
}) {
  await supabase.from("escrow_events").insert({
    job_id: input.job_id,
    from_state: input.from_state,
    to_state: input.to_state,
    actor_address: input.actor_address.toLowerCase(),
    amount_usdc: input.amount_usdc ?? null,
    tx_hash: input.tx_hash ?? null,
    notes: input.notes ?? null,
  });
}

export async function listEscrowEvents(jobId: string): Promise<EscrowEvent[]> {
  const { data, error } = await supabase
    .from("escrow_events")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as EscrowEvent[];
}

async function transition(
  jobId: string,
  from: EscrowState,
  to: EscrowState,
  actor: string,
  updates: Record<string, unknown>,
  meta?: { amount_usdc?: number; tx_hash?: string; notes?: string },
) {
  const { error } = await supabase
    .from("jobs")
    .update({ escrow_state: to, ...updates })
    .eq("id", jobId)
    .eq("escrow_state", from);
  if (error) throw error;
  await logEvent({
    job_id: jobId,
    from_state: from,
    to_state: to,
    actor_address: actor,
    amount_usdc: meta?.amount_usdc,
    tx_hash: meta?.tx_hash,
    notes: meta?.notes,
  });
}

export async function fundEscrow(input: {
  jobId: string;
  actor: string;
  amount: number;
  txHash?: string;
}) {
  return transition(
    input.jobId,
    "created",
    "funded",
    input.actor,
    {
      funded_amount_usdc: input.amount,
      funded_at: new Date().toISOString(),
      funding_tx_hash: input.txHash ?? null,
      status: "open",
    },
    { amount_usdc: input.amount, tx_hash: input.txHash },
  );
}

export async function hireFreelancer(input: {
  jobId: string;
  actor: string;
  freelancer: string;
  proposalId?: string;
}) {
  await transition(input.jobId, "funded", "in_progress", input.actor, {
    assigned_freelancer: input.freelancer.toLowerCase(),
    started_at: new Date().toISOString(),
    status: "in_progress",
    rejection_reason: null,
  });
  if (input.proposalId) {
    await supabase.from("proposals").update({ status: "accepted" }).eq("id", input.proposalId);
    await supabase
      .from("proposals")
      .update({ status: "rejected" })
      .eq("job_id", input.jobId)
      .neq("id", input.proposalId);
  }
}

/** §4.4 — client response window on submitted work. */
export const RESPONSE_WINDOW_DAYS = { milestone: 5, full: 14 } as const;

export function responseDeadline(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export function isResponseOverdue(job: { escrow_state?: string | null; response_deadline_at?: string | null }): boolean {
  if (job.escrow_state !== "submitted" || !job.response_deadline_at) return false;
  return new Date(job.response_deadline_at).getTime() < Date.now();
}

export async function submitWork(input: {
  jobId: string;
  actor: string;
  notes: string;
  url?: string;
}) {
  return transition(
    input.jobId,
    "in_progress",
    "submitted",
    input.actor,
    {
      work_submitted_at: new Date().toISOString(),
      submission_notes: input.notes,
      submission_url: input.url || null,
      response_deadline_at: responseDeadline(RESPONSE_WINDOW_DAYS.full),
      status: "in_review",
    },
    { notes: input.notes },
  );
}

export async function approveWork(input: { jobId: string; actor: string }) {
  return transition(input.jobId, "submitted", "approved", input.actor, {
    approved_at: new Date().toISOString(),
    status: "in_review",
  });
}

export async function requestRevision(input: { jobId: string; actor: string; reason: string }) {
  if (!input.reason.trim()) throw new Error("A rejection reason is required.");
  return transition(
    input.jobId,
    "submitted",
    "rejected",
    input.actor,
    { rejection_reason: input.reason, response_deadline_at: null, status: "in_progress" },
    { notes: input.reason },
  );
}

/** Freelancer picks the work back up after a rejection. */
export async function resumeAfterRejection(input: { jobId: string; actor: string }) {
  return transition(input.jobId, "rejected", "in_progress", input.actor, { status: "in_progress" });
}

/**
 * §4.4 — the response window expired. Depending on the job's configured
 * timeout action, the escrow either auto-approves or auto-opens an appeal.
 */
export async function resolveResponseTimeout(input: {
  jobId: string;
  actor: string;
  action: "auto_release" | "auto_appeal";
}) {
  await transition(input.jobId, "submitted", "timed_out", input.actor, { status: "in_review" }, {
    notes: `Client response window expired — ${input.action}`,
  });
  if (input.action === "auto_release") {
    return transition(input.jobId, "timed_out", "approved", input.actor, {
      approved_at: new Date().toISOString(),
      status: "in_review",
    });
  }
  return transition(input.jobId, "timed_out", "disputed", input.actor, {
    status: "disputed",
    rejection_reason: "Auto-appeal: client response window expired",
  });
}

export async function releasePayment(input: {
  jobId: string;
  actor: string;
  amount: number;
  txHash?: string;
}) {
  return transition(
    input.jobId,
    "approved",
    "released",
    input.actor,
    {
      released_at: new Date().toISOString(),
      release_tx_hash: input.txHash ?? null,
      status: "completed",
    },
    { amount_usdc: input.amount, tx_hash: input.txHash },
  );
}

export async function openAppeal(input: { jobId: string; actor: string; reason: string; from: EscrowState }) {
  return transition(
    input.jobId,
    input.from,
    "disputed",
    input.actor,
    { rejection_reason: input.reason, status: "disputed" },
    { notes: input.reason },
  );
}

/**
 * §4.5 — cancellation always requires a reason. Once a freelancer has been
 * selected, cancelling cannot auto-refund: it opens an appeal instead.
 */
export async function cancelEscrow(input: {
  jobId: string;
  actor: string;
  from: EscrowState;
  reason: string;
  hasFreelancer: boolean;
}) {
  const reason = input.reason.trim();
  if (!reason) throw new Error("A cancellation reason is required.");

  if (input.hasFreelancer) {
    return transition(
      input.jobId,
      input.from,
      "disputed",
      input.actor,
      { cancel_reason: reason, rejection_reason: reason, status: "disputed" },
      { notes: `Cancellation after selection — routed to appeal: ${reason}` },
    );
  }

  return transition(
    input.jobId,
    input.from,
    "cancelled",
    input.actor,
    { cancel_reason: reason, status: "cancelled" },
    { notes: reason },
  );
}
