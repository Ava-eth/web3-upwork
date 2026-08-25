import { supabase } from "@/integrations/supabase/client";

export interface MilestoneEscrowRecord {
  id: string;
  job_id: string;
  milestone_id: string;
  escrow_address: string;
  client_address: string;
  freelancer_address: string;
  amount_cgt: number;
  status: "funded" | "work_submitted" | "client_approved" | "released" | "appealed" | "refunded";
  proof_hash?: string | null;
  proof_text?: string | null;
  cancel_reason?: string | null;
  client_approved: boolean;
  freelancer_confirmed: boolean;
  submitted_at?: string | null;
  deadline_at?: string | null;
  tx_hash?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppealProofRecord {
  id: string;
  milestone_id: string;
  submitter_address: string;
  submitter_role: "client" | "freelancer";
  proof_text: string;
  attachment_url?: string | null;
  tx_hash?: string | null;
  created_at: string;
}

/** Record a newly deployed milestone escrow in the database */
export async function createMilestoneEscrowRecord(input: {
  jobId: string;
  milestoneId: string;
  escrowAddress: string;
  clientAddress: string;
  freelancerAddress: string;
  amountCgt: number;
  txHash?: string;
}) {
  const { data, error } = await supabase
    .from("milestone_escrows")
    .insert({
      job_id: input.jobId,
      milestone_id: input.milestoneId,
      escrow_address: input.escrowAddress,
      client_address: input.clientAddress.toLowerCase(),
      freelancer_address: input.freelancerAddress.toLowerCase(),
      amount_cgt: input.amountCgt,
      status: "funded",
      client_approved: false,
      freelancer_confirmed: false,
      tx_hash: input.txHash || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as MilestoneEscrowRecord;
}

/** Get milestone escrows for a job */
export async function listMilestoneEscrowsForJob(jobId: string): Promise<MilestoneEscrowRecord[]> {
  const { data, error } = await supabase
    .from("milestone_escrows")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as MilestoneEscrowRecord[];
}

/** Freelancer submits deliverable proof for a milestone */
export async function submitMilestoneWorkProof(input: {
  milestoneId: string;
  proofText: string;
  proofHash?: string;
}) {
  const now = new Date().toISOString();
  const deadline = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(); // 3-day approval window

  const { data, error } = await supabase
    .from("milestone_escrows")
    .update({
      status: "work_submitted",
      proof_text: input.proofText,
      proof_hash: input.proofHash || `0x${Buffer.from(input.proofText).toString("hex").slice(0, 32)}`,
      submitted_at: now,
      deadline_at: deadline,
      updated_at: now,
    })
    .eq("milestone_id", input.milestoneId)
    .select()
    .single();

  if (error) throw error;
  return data as MilestoneEscrowRecord;
}

/** Client approves deliverable (Step 2) */
export async function approveMilestoneByClient(milestoneId: string) {
  const { data, error } = await supabase
    .from("milestone_escrows")
    .update({
      status: "client_approved",
      client_approved: true,
      updated_at: new Date().toISOString(),
    })
    .eq("milestone_id", milestoneId)
    .select()
    .single();

  if (error) throw error;
  return data as MilestoneEscrowRecord;
}

/** Freelancer confirms completion and triggers CGT payment release (Step 3) */
export async function confirmMilestoneByFreelancer(milestoneId: string) {
  const { data, error } = await supabase
    .from("milestone_escrows")
    .update({
      status: "released",
      freelancer_confirmed: true,
      updated_at: new Date().toISOString(),
    })
    .eq("milestone_id", milestoneId)
    .select()
    .single();

  if (error) throw error;
  return data as MilestoneEscrowRecord;
}

/** Trigger mid-progress cancellation or deadline expiry appeal */
export async function openMilestoneAppeal(input: {
  milestoneId: string;
  reason: string;
}) {
  const { data, error } = await supabase
    .from("milestone_escrows")
    .update({
      status: "appealed",
      cancel_reason: input.reason,
      updated_at: new Date().toISOString(),
    })
    .eq("milestone_id", input.milestoneId)
    .select()
    .single();

  if (error) throw error;
  return data as MilestoneEscrowRecord;
}

/** Submit evidence proof for an open 3-day appeal */
export async function submitAppealProof(input: {
  milestoneId: string;
  submitterAddress: string;
  submitterRole: "client" | "freelancer";
  proofText: string;
  attachmentUrl?: string;
}) {
  const { data, error } = await supabase
    .from("appeal_proofs")
    .insert({
      milestone_id: input.milestoneId,
      submitter_address: input.submitterAddress.toLowerCase(),
      submitter_role: input.submitterRole,
      proof_text: input.proofText,
      attachment_url: input.attachmentUrl || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as AppealProofRecord;
}

/** List all submitted appeal evidence for a milestone */
export async function listAppealProofs(milestoneId: string): Promise<AppealProofRecord[]> {
  const { data, error } = await supabase
    .from("appeal_proofs")
    .select("*")
    .eq("milestone_id", milestoneId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data ?? []) as AppealProofRecord[];
}

/** Resolve an appealed milestone and adjust reputation scores (+10 winner, -20 loser) */
export async function resolveMilestoneDispute(input: {
  milestoneId: string;
  winnerAddress: string;
  loserAddress: string;
  clientRefundPct: number;
}) {
  const status = input.clientRefundPct >= 100 ? "refunded" : "released";

  const { data, error } = await supabase
    .from("milestone_escrows")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("milestone_id", input.milestoneId)
    .select()
    .single();

  if (error) throw error;

  // Reputation penalties/rewards
  try {
    // Reward winner +10
    const { data: winProf } = await supabase.from("profiles").select("reputation_score").eq("address", input.winnerAddress.toLowerCase()).maybeSingle();
    const winScore = Math.max(0, (winProf?.reputation_score ?? 100) + 10);
    await supabase.from("profiles").update({ reputation_score: winScore }).eq("address", input.winnerAddress.toLowerCase());

    // Penalize loser -20
    const { data: loseProf } = await supabase.from("profiles").select("reputation_score").eq("address", input.loserAddress.toLowerCase()).maybeSingle();
    const loseScore = Math.max(0, (loseProf?.reputation_score ?? 100) - 20);
    await supabase.from("profiles").update({ reputation_score: loseScore }).eq("address", input.loserAddress.toLowerCase());
  } catch (err) {
    console.error("Failed to update reputation scores:", err);
  }

  return data as MilestoneEscrowRecord;
}

export { approveMilestoneByClient as approveClientDeliverable };
export { confirmMilestoneByFreelancer as confirmFreelancerCompletion };
export { openMilestoneAppeal as cancelMilestoneWithAppeal };
export { submitAppealProof as uploadAppealProof };
