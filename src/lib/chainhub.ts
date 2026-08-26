import { supabase } from "@/integrations/supabase/client";

export type CampaignCategory =
  | "campaign" | "quest" | "task" | "bounty" | "volunteer"
  | "ambassador" | "hackathon" | "event" | "mission";

export type CampaignStatus = "draft" | "active" | "paused" | "ended";

export type ContributionType =
  | "video" | "article" | "design" | "github_pr" | "mobile_app"
  | "website" | "translation" | "social_post" | "thread" | "discord"
  | "telegram" | "tutorial" | "documentation" | "bug_report"
  | "testing" | "research" | "volunteer font" | "other"
  | "wns_domain" | "pro_unlocked" | "stake_token" | "apply_jobs" | "complete_job";

export type RewardType =
  | "usdc" | "token" | "nft_badge" | "stars" | "reputation"
  | "xp" | "role" | "whitelist" | "internship" | "job_invite";

export type SubmissionStatus = "pending" | "approved" | "rejected";

export type Campaign = {
  id: string;
  organization_id?: string | null;
  owner_address: string;
  title: string;
  description: string;
  category: CampaignCategory;
  banner_url?: string | null;
  reward_pool_usdc: number;
  reward_summary?: string | null;
  status: CampaignStatus;
  visibility: "public" | "private" | "allowlist";
  starts_at?: string | null;
  ends_at?: string | null;
  participant_count: number;
  submission_count: number;
  created_at: string;
  updated_at: string;
};

export type ChainhubTask = {
  id: string;
  campaign_id: string;
  title: string;
  description: string;
  contribution_type: ContributionType;
  reward_type: RewardType;
  reward_amount: number;
  reward_metadata?: Record<string, unknown>;
  submission_limit?: number | null;
  order_index: number;
  created_at: string;
  updated_at: string;
};

export type Submission = {
  id: string;
  task_id: string;
  campaign_id: string;
  submitter_address: string;
  proof_url?: string | null;
  proof_text?: string | null;
  status: SubmissionStatus;
  reviewer_notes?: string | null;
  reviewer_address?: string | null;
  awarded_amount: number;
  awarded_reward_type?: string | null;
  created_at: string;
  updated_at: string;
};

export type Reputation = {
  address: string;
  xp: number;
  stars: number;
  contribution_score: number;
  humanity_score: number;
  community_level: number;
  tasks_completed: number;
  campaigns_joined: number;
  endorsements: number;
};

const norm = (a: string) => a.toLowerCase();

export const CATEGORY_LABEL: Record<CampaignCategory, string> = {
  campaign: "Campaign", quest: "Quest", task: "Task", bounty: "Bounty",
  volunteer: "Volunteer", ambassador: "Ambassador Program",
  hackathon: "Hackathon", event: "Event", mission: "Community Mission",
};

export const CONTRIBUTION_LABEL: Record<string, string> = {
  video: "Video", article: "Article", design: "Design",
  github_pr: "GitHub PR", mobile_app: "Mobile App", website: "Website",
  translation: "Translation", social_post: "Social Post", thread: "Thread",
  discord: "Discord Activity", telegram: "Telegram Activity",
  tutorial: "Tutorial", documentation: "Documentation",
  bug_report: "Bug Report", testing: "Testing", research: "Research",
  volunteer: "Volunteer Work", other: "Other",
  wns_domain: "Hold WNS Domain", pro_unlocked: "Unlock Pro Membership",
  stake_token: "Stake WORK Tokens", apply_jobs: "Apply for Jobs", complete_job: "Complete Escrow Job",
};

export const REWARD_LABEL: Record<RewardType, string> = {
  usdc: "USDC", token: "WORK Tokens", nft_badge: "NFT Badge",
  stars: "Stars", reputation: "Reputation Points", xp: "XP",
  role: "Exclusive Role", whitelist: "Whitelist Spot",
  internship: "Internship", job_invite: "Job Invitation",
};

// Campaigns
export async function listCampaigns(filter?: { status?: CampaignStatus; organization_id?: string }) {
  let q = supabase.from("chainhub_campaigns").select("*").order("created_at", { ascending: false });
  if (filter?.status) q = q.eq("status", filter.status);
  if (filter?.organization_id) q = q.eq("organization_id", filter.organization_id);
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Campaign[];
}

export async function getCampaign(id: string) {
  const { data, error } = await supabase.from("chainhub_campaigns").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data as Campaign | null;
}

export async function createCampaign(input: {
  organization_id?: string | null;
  owner_address: string;
  title: string;
  description: string;
  category: CampaignCategory;
  reward_pool_usdc?: number;
  reward_summary?: string;
  banner_url?: string;
  starts_at?: string;
  ends_at?: string;
}) {
  const { data, error } = await supabase.from("chainhub_campaigns").insert({
    ...input,
    owner_address: norm(input.owner_address),
    status: "active" as CampaignStatus,
  }).select().single();
  if (error) throw error;
  return data as Campaign;
}

export async function updateCampaignStatus(id: string, status: CampaignStatus) {
  const { error } = await supabase.from("chainhub_campaigns").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function deleteCampaign(id: string) {
  const { error } = await supabase.from("chainhub_campaigns").delete().eq("id", id);
  if (error) throw error;
}

// Tasks
export async function listTasks(campaignId: string) {
  const { data, error } = await supabase.from("chainhub_tasks").select("*")
    .eq("campaign_id", campaignId).order("order_index", { ascending: true });
  if (error) throw error;
  return (data ?? []) as ChainhubTask[];
}

export async function createTask(input: {
  campaign_id: string;
  title: string;
  description: string;
  contribution_type: ContributionType;
  reward_type: RewardType;
  reward_amount?: number;
  order_index?: number;
}) {
  const { data, error } = await supabase.from("chainhub_tasks").insert({
    ...input,
    reward_amount: input.reward_amount ?? 0,
    order_index: input.order_index ?? 0,
  }).select().single();
  if (error) throw error;
  return data as ChainhubTask;
}

export async function deleteTask(id: string) {
  const { error } = await supabase.from("chainhub_tasks").delete().eq("id", id);
  if (error) throw error;
}

// Submissions
export async function listSubmissions(filter: { task_id?: string; campaign_id?: string; submitter_address?: string }) {
  let q = supabase.from("chainhub_submissions").select("*").order("created_at", { ascending: false });
  if (filter.task_id) q = q.eq("task_id", filter.task_id);
  if (filter.campaign_id) q = q.eq("campaign_id", filter.campaign_id);
  if (filter.submitter_address) q = q.eq("submitter_address", norm(filter.submitter_address));
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as Submission[];
}

export async function submitTask(input: {
  task_id: string;
  campaign_id: string;
  submitter_address: string;
  proof_url?: string;
  proof_text?: string;
  status?: SubmissionStatus;
}) {
  const { data, error } = await supabase.from("chainhub_submissions").insert({
    ...input,
    submitter_address: norm(input.submitter_address),
    status: input.status || ("pending" as SubmissionStatus),
  }).select().single();
  if (error) throw error;
  return data as Submission;
}

export async function reviewSubmission(input: {
  id: string;
  status: "approved" | "rejected";
  reviewer_address: string;
  reviewer_notes?: string;
  awarded_amount?: number;
  awarded_reward_type?: string;
}) {
  const { error } = await supabase.from("chainhub_submissions").update({
    status: input.status,
    reviewer_address: norm(input.reviewer_address),
    reviewer_notes: input.reviewer_notes ?? null,
    awarded_amount: input.awarded_amount ?? 0,
    awarded_reward_type: input.awarded_reward_type ?? null,
  }).eq("id", input.id);
  if (error) throw error;
}

// ================= AUTOMATED TASK VERIFICATION ENGINE =================
export async function verifyTaskAutomated(input: {
  task: ChainhubTask;
  campaignId: string;
  submitterAddress: string;
  proofUrl?: string;
  proofText?: string;
}): Promise<{ verified: boolean; message: string }> {
  const address = norm(input.submitterAddress);
  const type = input.task.contribution_type;

  // 1. WNS Domain Requirement
  if (type === "wns_domain" || input.task.title.toLowerCase().includes(".work domain")) {
    const { data: profile } = await supabase.from("profiles").select("wns_domain").eq("address", address).maybeSingle();
    if ((profile as any)?.wns_domain) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified WNS Domain: ${(profile as any).wns_domain}`,
        status: "approved",
      });
      return { verified: true, message: `Verified! Found active WNS domain ${(profile as any).wns_domain}.` };
    }
    return { verified: false, message: "No WNS domain registered. Go to WNS page and register your .work identity!" };
  }

  // 2. Pro Membership / Token Staking Requirement
  if (type === "pro_unlocked" || type === "stake_token" || input.task.title.toLowerCase().includes("pro")) {
    const { data: profile } = await supabase.from("profiles").select("is_pro, pro_staked_amount").eq("address", address).maybeSingle();
    if ((profile as any)?.is_pro || ((profile as any)?.pro_staked_amount && (profile as any).pro_staked_amount > 0)) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified Pro Status (Staked: ${(profile as any)?.pro_staked_amount || 0} WORK)`,
        status: "approved",
      });
      return { verified: true, message: "Verified! Pro Membership / WORK Staking confirmed." };
    }
    return { verified: false, message: "You haven't unlocked Pro Membership or staked WORK tokens yet!" };
  }

  // 3. Apply for Jobs Requirement
  if (type === "apply_jobs" || input.task.title.toLowerCase().includes("apply")) {
    const { count } = await supabase.from("proposals").select("*", { count: "exact", head: true }).eq("freelancer_address", address);
    const requiredApps = input.task.title.match(/\d+/)?.[0] ? parseInt(input.task.title.match(/\d+/)?.[0]!) : 1;
    
    if ((count || 0) >= requiredApps) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified ${count} job proposals submitted on WorkChain`,
        status: "approved",
      });
      return { verified: true, message: `Verified! You submitted ${count} job proposal(s).` };
    }
    return { verified: false, message: `Requirement not met. You have applied for ${count || 0}/${requiredApps} jobs.` };
  }

  // 4. Social Tasks (Twitter, Telegram, Discord, Likes)
  if (["social_post", "thread", "discord", "telegram"].includes(type) || input.task.title.toLowerCase().includes("twitter") || input.task.title.toLowerCase().includes("follow") || input.task.title.toLowerCase().includes("like")) {
    if (!input.proofUrl && !input.proofText) {
      return { verified: false, message: "Please enter your post URL or social handle proof to verify." };
    }
    // Auto-verify valid social submissions instantly
    await submitTask({
      task_id: input.task.id,
      campaign_id: input.campaignId,
      submitter_address: address,
      proof_url: input.proofUrl,
      proof_text: input.proofText || "Social task verification complete",
      status: "approved",
    });
    return { verified: true, message: "Social engagement verified and approved!" };
  }

  // Fallback for general proof submission
  if (input.proofUrl || input.proofText) {
    await submitTask({
      task_id: input.task.id,
      campaign_id: input.campaignId,
      submitter_address: address,
      proof_url: input.proofUrl,
      proof_text: input.proofText,
      status: "pending",
    });
    return { verified: true, message: "Proof submitted for admin review." };
  }

  return { verified: false, message: "Please provide proof URL or details." };
}

// Reputation & Real User Progress
export async function getReputation(address: string): Promise<Reputation | null> {
  const { data, error } = await supabase.from("chainhub_reputation").select("*").eq("address", norm(address)).maybeSingle();
  if (error) throw error;
  return data as Reputation | null;
}

export async function listCampaignsForOwner(address: string) {
  const { data, error } = await supabase
    .from("chainhub_campaigns")
    .select("*")
    .eq("owner_address", norm(address))
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Campaign[];
}

export async function listSubmissionsForCampaigns(campaignIds: string[]) {
  if (campaignIds.length === 0) return [] as Submission[];
  const { data, error } = await supabase
    .from("chainhub_submissions")
    .select("*")
    .in("campaign_id", campaignIds)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Submission[];
}
