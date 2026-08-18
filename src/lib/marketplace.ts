import { supabase } from "@/integrations/supabase/client";

// Legacy types for backward compatibility
export type Certification = {
  name: string;
  issuer?: string;
  year?: string;
  url?: string;
};

export type Profile = {
  address: string;
  display_name: string | null;
  bio: string | null;
  skills: string[];
  avatar_url: string | null;
  role: string;
  created_at: string;
  updated_at: string;
  is_premium?: boolean;
  escrow_balance_usdc?: number;
  title?: string | null;
  hourly_rate_usdc?: number | null;
  availability?: string | null;
  location?: string | null;
  timezone?: string | null;
  languages?: string[];
  website?: string | null;
  twitter?: string | null;
  github?: string | null;
  linkedin?: string | null;
  years_experience?: number | null;
  banner_url?: string | null;
  premium_tx_hash?: string | null;
  resume_url?: string | null;
  resume_filename?: string | null;
  certifications?: Certification[];
  intro_video_url?: string | null;
  tagline?: string | null;
  email?: string | null;
  phone?: string | null;
  // WorkChain sovereign network fields
  work_balance?: number;
  work_staked?: number;
  work_unstaking?: number;
  kyc_attestation?: string | null;
  kyc_verified_at?: string | null;
  kyc_provider?: string | null;
  reputation_score?: number;
  badge_tier?: string;
  guardians?: string[];
  recovery_time_lock_hours?: number;
  recovery_status?: string;
};

function normalizeProfile(raw: any): Profile {
  const certifications = Array.isArray(raw.certifications)
    ? raw.certifications
    : [];
  return {
    ...raw,
    certifications,
    work_balance: Number(raw.work_balance ?? 0),
    work_staked: Number(raw.work_staked ?? 0),
    work_unstaking: Number(raw.work_unstaking ?? 0),
    reputation_score: Number(raw.reputation_score ?? 0),
    guardians: Array.isArray(raw.guardians) ? raw.guardians : [],
    recovery_time_lock_hours: Number(raw.recovery_time_lock_hours ?? 72),
  } as Profile;
}

export type AccountType = "freelancer" | "client" | "anonymous";

export async function getAccountTypes(address: string): Promise<AccountType[]> {
  const { data, error } = await supabase
    .from("account_types")
    .select("account_type")
    .eq("address", normalizeAddress(address));
  if (error) throw error;
  return (data ?? []).map((r) => r.account_type as AccountType);
}

export async function addAccountType(address: string, type: AccountType) {
  // Ensure a profiles row exists so premium flag / balance can be read by the trigger
  await supabase.from("profiles").upsert(
    { address: normalizeAddress(address) },
    { onConflict: "address", ignoreDuplicates: true },
  );
  const { error } = await supabase.from("account_types").insert({
    address: normalizeAddress(address),
    account_type: type,
  });
  if (error) throw error;
}

export type Organisation = {
  id: string;
  owner_address: string;
  name: string;
  slug: string | null;
  website: string | null;
  logo_url: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export async function listOrganisationsForOwner(address: string): Promise<Organisation[]> {
  const { data, error } = await supabase
    .from("organisations")
    .select("*")
    .eq("owner_address", normalizeAddress(address))
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Organisation[];
}

export async function createOrganisation(input: {
  owner_address: string;
  name: string;
  website?: string;
  description?: string;
}) {
  const { data, error } = await supabase
    .from("organisations")
    .insert({
      owner_address: normalizeAddress(input.owner_address),
      name: input.name,
      website: input.website ?? null,
      description: input.description ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Organisation;
}

type WorkspaceEntity =
  | "client_contacts"
  | "projects"
  | "team_members"
  | "builders";

export async function listWorkspaceRows(entity: WorkspaceEntity, organisationId: string) {
  const { data, error } = await supabase
    .from(entity)
    .select("*")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as any[];
}

export async function createWorkspaceRow(
  entity: WorkspaceEntity,
  row: Record<string, any>,
) {
  const { data, error } = await supabase.from(entity).insert(row).select().single();
  if (error) throw error;
  return data;
}

export async function deleteWorkspaceRow(entity: WorkspaceEntity, id: string) {
  const { error } = await supabase.from(entity).delete().eq("id", id);
  if (error) throw error;
}

export type Job = {
  id: string;
  client_address: string;
  title: string;
  description: string;
  budget_usdc: number | null;
  hourly_rate_min: number | null;
  hourly_rate_max: number | null;
  contract_type: "fixed" | "hourly";
  job_type: string;
  experience_level: string;
  location: string;
  duration_weeks: number | null;
  currency: string;
  organization_id: string | null;
  tags: string[];
  status: string;
  views: number;
  escrow_state?: string | null;
  assigned_freelancer?: string | null;
  bond_usd?: number | null;
  response_deadline_at?: string | null;
  timeout_action?: string | null;
  cancel_reason?: string | null;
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

export type TalentResult = Profile & { account_types?: string[] };

/** Search freelancer profiles by name, tagline, title, bio, skills or address. */
export async function searchTalent(term: string, limit = 40): Promise<Profile[]> {
  const t = term.trim();
  let query = supabase
    .from("profiles")
    .select("*")
    .order("reputation_score", { ascending: false })
    .limit(limit);

  if (t) {
    const like = `%${t.replace(/[%,]/g, "")}%`;
    query = query.or(
      [
        `display_name.ilike.${like}`,
        `title.ilike.${like}`,
        `tagline.ilike.${like}`,
        `bio.ilike.${like}`,
        `location.ilike.${like}`,
        `address.ilike.${like}`,
      ].join(","),
    );
  }

  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []).map(normalizeProfile);
  if (!t) return rows;
  // Include skill matches that the SQL `or` filter can't express on arrays.
  const skillMatches = await supabase
    .from("profiles")
    .select("*")
    .contains("skills", [t])
    .limit(limit);
  const merged = [...rows, ...((skillMatches.data ?? []) as any[]).map(normalizeProfile)];
  const seen = new Set<string>();
  return merged.filter((p) => {
    const key = normalizeAddress(p.address);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Search client organisations by name, description or website. */
export async function searchClients(term: string, limit = 40): Promise<Organisation[]> {
  const t = term.trim();
  let query = supabase
    .from("organisations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (t) {
    const like = `%${t.replace(/[%,]/g, "")}%`;
    query = query.or(
      [
        `name.ilike.${like}`,
        `description.ilike.${like}`,
        `website.ilike.${like}`,
        `owner_address.ilike.${like}`,
      ].join(","),
    );
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Organisation[];
}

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
  budget_usdc: number | null;
  hourly_rate_min: number | null;
  hourly_rate_max: number | null;
  contract_type: "fixed" | "hourly";
  job_type: string;
  experience_level: string;
  location: string;
  duration_weeks: number | null;
  currency: string;
  organization_id: string | null;
  tags: string[];
  bond_usd?: number;
  response_window_days?: number;
  timeout_action?: "auto_release" | "auto_appeal";
}) {
  const { data, error} = await supabase
    .from("jobs")
    .insert({ 
      ...input, 
      client_address: normalizeAddress(input.client_address),
      status: "open",
      views: 0
    })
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
  return data ? normalizeProfile(data) : null;
}

export async function upsertProfile(input: {
  address: string;
  display_name?: string;
  bio?: string;
  skills?: string[];
  role?: string;
  title?: string | null;
  tagline?: string | null;
  hourly_rate_usdc?: number | null;
  availability?: string | null;
  location?: string | null;
  timezone?: string | null;
  languages?: string[];
  website?: string | null;
  twitter?: string | null;
  github?: string | null;
  linkedin?: string | null;
  years_experience?: number | null;
  avatar_url?: string | null;
  banner_url?: string | null;
  resume_url?: string | null;
  resume_filename?: string | null;
  certifications?: Certification[];
  intro_video_url?: string | null;
  email?: string | null;
  phone?: string | null;
  kyc_attestation?: string | null;
  kyc_provider?: string | null;
  kyc_verified_at?: string | null;
  guardians?: string[];
  recovery_time_lock_hours?: number;
}) {
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ ...input, address: normalizeAddress(input.address) } as any, { onConflict: "address" })
    .select()
    .single();
  if (error) throw error;
  return normalizeProfile(data);
}

export async function activatePremium(input: {
  address: string;
  tx_hash: string;
  amount_usdc: number;
}) {
  const address = normalizeAddress(input.address);
  const current = await getProfile(address);
  const newBalance = Number(current?.escrow_balance_usdc ?? 0) + input.amount_usdc;
  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        address,
        is_premium: true,
        escrow_balance_usdc: newBalance,
        premium_tx_hash: input.tx_hash,
      },
      { onConflict: "address" },
    )
    .select()
    .single();
  if (error) throw error;
  return normalizeProfile(data);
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
