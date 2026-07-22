import { supabase } from "@/integrations/supabase/client";

// Legacy types for backward compatibility
export type Profile = {
  address: string;
  display_name: string | null;
  bio: string | null;
  skills: string[];
  avatar_url: string | null;
  role: string;
  created_at: string;
  updated_at: string;
};

export type Job = {
  id: string;
  client_address: string;
  title: string;
  description: string;
  budget_usdc: number;
  tags: string[];
  status: string;
  created_at: string;
  updated_at: string;
};

export type Proposal = {
  id: string;
  job_id: string;
  freelancer_address: string;
  message: string;
  bid_usdc: number;
  status: string;
  created_at: string;
};

export const normalizeAddress = (a?: string | null) =>
  (a ?? "").toLowerCase();

export const shortAddress = (a?: string | null) => {
  if (!a) return "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
};

export async function listJobs(): Promise<Job[]> {
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Job[];
}

export async function getJob(id: string): Promise<Job | null> {
  const { data, error } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Job | null;
}

export async function createJob(input: {
  client_address: string;
  title: string;
  description: string;
  budget_usdc: number;
  tags: string[];
}) {
  const { data, error } = await supabase
    .from("jobs")
    .insert({ ...input, client_address: normalizeAddress(input.client_address) })
    .select()
    .single();
  if (error) throw error;
  return data as Job;
}

export async function listProposalsForJob(jobId: string): Promise<Proposal[]> {
  const { data, error } = await supabase
    .from("proposals")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Proposal[];
}

export async function submitProposal(input: {
  job_id: string;
  freelancer_address: string;
  message: string;
  bid_usdc: number;
}) {
  const { data, error } = await supabase
    .from("proposals")
    .insert({ ...input, freelancer_address: normalizeAddress(input.freelancer_address) })
    .select()
    .single();
  if (error) throw error;
  return data as Proposal;
}

export async function getProfile(address: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("address", normalizeAddress(address))
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function upsertProfile(input: {
  address: string;
  display_name: string;
  bio: string;
  skills: string[];
  role: string;
}) {
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ ...input, address: normalizeAddress(input.address) })
    .select()
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function listJobsForClient(address: string): Promise<Job[]> {
  const { data, error } = await supabase
    .from("jobs")
    .select("*")
    .eq("client_address", normalizeAddress(address))
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Job[];
}

export async function listProposalsForFreelancer(address: string): Promise<Proposal[]> {
  const { data, error } = await supabase
    .from("proposals")
    .select("*")
    .eq("freelancer_address", normalizeAddress(address))
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Proposal[];
}

export function formatSalaryRange(
  min?: number,
  max?: number,
  isPublic: boolean = true
): string {
  if (!isPublic) return "Competitive";
  if (!min && !max) return "Not specified";
  if (min && max) return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
  if (min) return `From $${min.toLocaleString()}`;
  if (max) return `Up to $${max.toLocaleString()}`;
  return "Not specified";
}
