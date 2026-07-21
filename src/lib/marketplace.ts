import { supabase } from "@/integrations/supabase/client";
import type { 
  ExtendedJob, 
  ExtendedProfile, 
  Organization, 
  Milestone, 
  Review,
  PortfolioLink,
  JobType,
  CompensationType 
} from "./extended-types";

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


// ============================================
// EXTENDED FEATURES - Organizations
// ============================================

export async function getOrganization(walletAddress: string): Promise<Organization | null> {
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("wallet_address", normalizeAddress(walletAddress))
    .maybeSingle();
  if (error) throw error;
  return data as Organization | null;
}

export async function createOrganization(input: {
  wallet_address: string;
  name: string;
  description?: string;
  website?: string;
  industry?: string;
}) {
  const { data, error } = await supabase
    .from("organizations")
    .insert({ ...input, wallet_address: normalizeAddress(input.wallet_address) })
    .select()
    .single();
  if (error) throw error;
  return data as Organization;
}

export async function updateOrganization(
  walletAddress: string,
  updates: Partial<Organization>
) {
  const { data, error } = await supabase
    .from("organizations")
    .update(updates)
    .eq("wallet_address", normalizeAddress(walletAddress))
    .select()
    .single();
  if (error) throw error;
  return data as Organization;
}

export async function listVerifiedOrganizations(): Promise<Organization[]> {
  const { data, error } = await supabase
    .from("organizations")
    .select("*")
    .eq("verified", true)
    .order("trust_score", { ascending: false });
  if (error) throw error;
  return data as Organization[];
}

// ============================================
// EXTENDED FEATURES - Milestones & Escrow
// ============================================

export async function createMilestone(input: {
  job_id: string;
  proposal_id?: string;
  title: string;
  description?: string;
  amount_usdc: number;
  due_date?: string;
}) {
  const { data, error } = await supabase
    .from("milestones")
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return data as Milestone;
}

export async function getMilestonesForJob(jobId: string): Promise<Milestone[]> {
  const { data, error } = await supabase
    .from("milestones")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data as Milestone[];
}

export async function updateMilestoneStatus(
  milestoneId: string,
  status: Milestone["status"],
  additionalUpdates?: Partial<Milestone>
) {
  const updates = { status, ...additionalUpdates };
  const { data, error } = await supabase
    .from("milestones")
    .update(updates)
    .eq("id", milestoneId)
    .select()
    .single();
  if (error) throw error;
  return data as Milestone;
}

// ============================================
// EXTENDED FEATURES - Reviews & Reputation
// ============================================

export async function createReview(input: {
  job_id: string;
  reviewer_address: string;
  reviewee_address: string;
  rating: number;
  review_text?: string;
  communication_rating?: number;
  quality_rating?: number;
  timeliness_rating?: number;
  review_type: Review["review_type"];
}) {
  const { data, error } = await supabase
    .from("reviews")
    .insert({
      ...input,
      reviewer_address: normalizeAddress(input.reviewer_address),
      reviewee_address: normalizeAddress(input.reviewee_address),
    })
    .select()
    .single();
  if (error) throw error;
  return data as Review;
}

export async function getReviewsForAddress(address: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_address", normalizeAddress(address))
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data as Review[];
}

export async function getAverageRating(address: string): Promise<number> {
  const reviews = await getReviewsForAddress(address);
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return sum / reviews.length;
}

// ============================================
// EXTENDED FEATURES - Enhanced Profile
// ============================================

export async function updateProfileVerification(
  address: string,
  verificationData: {
    github_username?: string;
    twitter_handle?: string;
    ens_name?: string;
    discord_handle?: string;
    verified_developer?: boolean;
    verified_identity?: boolean;
    kyc_completed?: boolean;
  }
) {
  const { data, error } = await supabase
    .from("profiles")
    .update(verificationData)
    .eq("address", normalizeAddress(address))
    .select()
    .single();
  if (error) throw error;
  return data as ExtendedProfile;
}

export async function addPortfolioLink(
  address: string,
  link: PortfolioLink
) {
  const profile = await getProfile(address);
  if (!profile) throw new Error("Profile not found");
  
  const currentLinks = (profile as any).portfolio_links || [];
  const updatedLinks = [...currentLinks, link];
  
  const { data, error } = await supabase
    .from("profiles")
    .update({ portfolio_links: updatedLinks })
    .eq("address", normalizeAddress(address))
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateReputation(
  address: string,
  updates: {
    jobs_completed?: number;
    total_earned_usd?: number;
    success_rate?: number;
    reputation_score?: number;
  }
) {
  const { data, error } = await supabase
    .from("profiles")
    .update(updates)
    .eq("address", normalizeAddress(address))
    .select()
    .single();
  if (error) throw error;
  return data as ExtendedProfile;
}

// ============================================
// EXTENDED FEATURES - Advanced Job Search
// ============================================

export async function searchJobs(filters: {
  job_type?: JobType | JobType[];
  compensation_type?: CompensationType;
  experience_level?: string;
  location_type?: string;
  min_budget?: number;
  max_budget?: number;
  tags?: string[];
  verified_companies_only?: boolean;
  escrow_enabled_only?: boolean;
}): Promise<ExtendedJob[]> {
  let query = supabase
    .from("jobs")
    .select("*")
    .eq("status", "open");

  if (filters.job_type) {
    if (Array.isArray(filters.job_type)) {
      query = query.in("job_type", filters.job_type);
    } else {
      query = query.eq("job_type", filters.job_type);
    }
  }

  if (filters.compensation_type) {
    query = query.eq("compensation_type", filters.compensation_type);
  }

  if (filters.experience_level) {
    query = query.eq("experience_level", filters.experience_level);
  }

  if (filters.location_type) {
    query = query.eq("location_type", filters.location_type);
  }

  if (filters.min_budget) {
    query = query.gte("budget_usdc", filters.min_budget);
  }

  if (filters.max_budget) {
    query = query.lte("budget_usdc", filters.max_budget);
  }

  if (filters.verified_companies_only) {
    query = query.eq("company_verified", true);
  }

  if (filters.escrow_enabled_only) {
    query = query.eq("escrow_enabled", true);
  }

  if (filters.tags && filters.tags.length > 0) {
    query = query.contains("tags", filters.tags);
  }

  query = query.order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) throw error;
  return data as ExtendedJob[];
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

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

export function calculateTrustScore(org: Organization): string {
  const score = org.trust_score;
  if (score >= 90) return "Excellent";
  if (score >= 75) return "Very Good";
  if (score >= 60) return "Good";
  if (score >= 40) return "Fair";
  return "New";
}

export function getReputationBadge(profile: ExtendedProfile): string {
  if (profile.jobs_completed >= 50 && profile.success_rate >= 95) return "Elite";
  if (profile.jobs_completed >= 25 && profile.success_rate >= 90) return "Expert";
  if (profile.jobs_completed >= 10 && profile.success_rate >= 85) return "Pro";
  if (profile.jobs_completed >= 3) return "Established";
  return "New";
}
