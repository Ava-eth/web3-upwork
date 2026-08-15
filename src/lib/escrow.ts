import { supabase } from "@/integrations/supabase/client";

export type EscrowState =
  | "created"
  | "funded"
  | "in_progress"
  | "submitted"
  | "approved"
  | "released"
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
  approved: "Approved",
  released: "Released",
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
  return transition(
    input.jobId,
    "submitted",
    "in_progress",
    input.actor,
    { rejection_reason: input.reason, status: "in_progress" },
    { notes: input.reason },
  );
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

export async function cancelEscrow(input: { jobId: string; actor: string; from: EscrowState }) {
  return transition(input.jobId, input.from, "cancelled", input.actor, { status: "cancelled" });
}
