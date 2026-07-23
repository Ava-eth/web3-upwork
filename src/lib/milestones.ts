import { supabase } from "@/integrations/supabase/client";

export type MilestoneStatus =
  | "pending"
  | "in_progress"
  | "submitted"
  | "revision_requested"
  | "approved"
  | "paid";

export type Milestone = {
  id: string;
  job_id: string;
  title: string;
  description: string;
  amount_usdc: number;
  deadline: string | null;
  order_index: number;
  status: MilestoneStatus;
  submitted_at: string | null;
  submission_notes: string | null;
  submission_files: string[];
  approved_at: string | null;
  approved_by: string | null;
  approval_notes: string | null;
  paid_at: string | null;
  payment_tx_hash: string | null;
  revision_count: number;
  revision_notes: string | null;
  created_at: string;
  updated_at: string;
};

// Get milestones for a job
export async function getMilestonesForJob(jobId: string): Promise<Milestone[]> {
  const { data, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("job_id", jobId)
    .order("order_index", { ascending: true });

  if (error) throw error;
  return data as Milestone[];
}

// Get a single milestone
export async function getMilestone(id: string): Promise<Milestone | null> {
  const { data, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data as Milestone | null;
}

// Create milestone
export async function createMilestone(input: {
  job_id: string;
  title: string;
  description: string;
  amount_usdc: number;
  deadline?: string;
  order_index?: number;
}) {
  const { data, error } = await supabase
    .from("milestones")
    .insert({
      ...input,
      status: "pending" as MilestoneStatus,
      order_index: input.order_index ?? 0,
      submission_files: [],
      revision_count: 0,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Milestone;
}

// Create multiple milestones at once
export async function createMilestones(
  milestones: Array<{
    job_id: string;
    title: string;
    description: string;
    amount_usdc: number;
    deadline?: string;
    order_index: number;
  }>
) {
  const { data, error } = await supabase
    .from("milestones")
    .insert(
      milestones.map((m) => ({
        ...m,
        status: "pending" as MilestoneStatus,
        submission_files: [],
        revision_count: 0,
      }))
    )
    .select();

  if (error) throw error;
  return data as Milestone[];
}

// Update milestone status
export async function updateMilestoneStatus(id: string, status: MilestoneStatus) {
  const updates: Partial<Milestone> = { status };

  if (status === "in_progress") {
    // No additional fields needed
  } else if (status === "submitted") {
    updates.submitted_at = new Date().toISOString();
  } else if (status === "approved") {
    updates.approved_at = new Date().toISOString();
  } else if (status === "paid") {
    updates.paid_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from("milestones")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as Milestone;
}

// Submit milestone work
export async function submitMilestone(input: {
  id: string;
  submission_notes: string;
  submission_files: string[];
}) {
  const { data, error } = await supabase
    .from("milestones")
    .update({
      status: "submitted" as MilestoneStatus,
      submission_notes: input.submission_notes,
      submission_files: input.submission_files,
      submitted_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .select()
    .single();

  if (error) throw error;
  return data as Milestone;
}

// Approve milestone
export async function approveMilestone(input: {
  id: string;
  approved_by: string;
  approval_notes?: string;
}) {
  const { data, error } = await supabase
    .from("milestones")
    .update({
      status: "approved" as MilestoneStatus,
      approved_at: new Date().toISOString(),
      approved_by: input.approved_by.toLowerCase(),
      approval_notes: input.approval_notes ?? null,
    })
    .eq("id", input.id)
    .select()
    .single();

  if (error) throw error;
  return data as Milestone;
}

// Request revision
export async function requestRevision(input: { id: string; revision_notes: string }) {
  // Get current milestone to increment revision count
  const current = await getMilestone(input.id);
  if (!current) throw new Error("Milestone not found");

  const { data, error } = await supabase
    .from("milestones")
    .update({
      status: "revision_requested" as MilestoneStatus,
      revision_notes: input.revision_notes,
      revision_count: current.revision_count + 1,
    })
    .eq("id", input.id)
    .select()
    .single();

  if (error) throw error;
  return data as Milestone;
}

// Mark milestone as paid (called after blockchain transaction)
export async function markMilestonePaid(input: { id: string; payment_tx_hash: string }) {
  const { data, error } = await supabase
    .from("milestones")
    .update({
      status: "paid" as MilestoneStatus,
      paid_at: new Date().toISOString(),
      payment_tx_hash: input.payment_tx_hash,
    })
    .eq("id", input.id)
    .select()
    .single();

  if (error) throw error;
  return data as Milestone;
}

// Delete milestone (only if pending)
export async function deleteMilestone(id: string) {
  const { error } = await supabase
    .from("milestones")
    .delete()
    .eq("id", id)
    .eq("status", "pending");

  if (error) throw error;
}

// Calculate milestone statistics
export function calculateMilestoneStats(milestones: Milestone[]) {
  const total = milestones.length;
  const completed = milestones.filter((m) => m.status === "paid").length;
  const inProgress = milestones.filter((m) =>
    ["in_progress", "submitted", "revision_requested"].includes(m.status)
  ).length;
  const pending = milestones.filter((m) => m.status === "pending").length;

  const totalAmount = milestones.reduce((sum, m) => sum + Number(m.amount_usdc), 0);
  const paidAmount = milestones
    .filter((m) => m.status === "paid")
    .reduce((sum, m) => sum + Number(m.amount_usdc), 0);

  return {
    total,
    completed,
    inProgress,
    pending,
    totalAmount,
    paidAmount,
    percentageComplete: total > 0 ? (completed / total) * 100 : 0,
  };
}

// Get milestone status label
export function getMilestoneStatusLabel(status: MilestoneStatus): string {
  const labels: Record<MilestoneStatus, string> = {
    pending: "Pending",
    in_progress: "In Progress",
    submitted: "Submitted",
    revision_requested: "Revision Requested",
    approved: "Approved",
    paid: "Paid",
  };
  return labels[status];
}

// Get milestone status color
export function getMilestoneStatusColor(status: MilestoneStatus): string {
  const colors: Record<MilestoneStatus, string> = {
    pending: "text-gray-600 bg-gray-100",
    in_progress: "text-blue-600 bg-blue-100",
    submitted: "text-purple-600 bg-purple-100",
    revision_requested: "text-orange-600 bg-orange-100",
    approved: "text-green-600 bg-green-100",
    paid: "text-emerald-600 bg-emerald-100",
  };
  return colors[status];
}
