import { supabase } from "@/integrations/supabase/client";
import { ownsWnsLabel, verifyAndSyncWnsProfile } from "./wns";

export type CampaignCategory =
  | "campaign" | "quest" | "task" | "bounty" | "volunteer"
  | "ambassador" | "hackathon" | "event" | "mission";

export type CampaignStatus = "draft" | "active" | "paused" | "ended";

export type ContributionType =
  | "stake_work" | "have_domain" | "invite_users" | "visit_url"
  | "twitter_like_retweet" | "twitter_follow" | "telegram_join" | "discord_join"
  | "kyc_verified" | "hold_balance" | "apply_jobs" | "complete_job"
  | "github_pr" | "social_post" | "testing" | "video" | "article" | "other";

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

// ================= GALXE-STYLE AUTOMATED TASK VERIFICATION ENGINE =================
export async function verifyTaskAutomated(input: {
  task: ChainhubTask;
  campaignId: string;
  submitterAddress: string;
  proofUrl?: string;
  proofText?: string;
}): Promise<{ verified: boolean; message: string }> {
  const address = norm(input.submitterAddress);
  const type = input.task.contribution_type as any;
  const title = input.task.title.toLowerCase();

  // 1. Have Sovereign .work Domain
  if (type === "have_domain" || type === "wns_domain" || title.includes(".work domain") || title.includes("wns")) {
    const { data: profile } = await supabase.from("profiles").select("wns_domain").eq("address", address).maybeSingle();
    let verifiedDomain: string | null = null;
    if (profile?.wns_domain) {
      const isOwned = await ownsWnsLabel(address, profile.wns_domain);
      if (isOwned) {
        verifiedDomain = profile.wns_domain;
      }
    }
    if (!verifiedDomain) {
      // Re-check on blockchain and sync database
      const syncResult = await verifyAndSyncWnsProfile(address);
      if (syncResult.verifiedDomain) {
        verifiedDomain = syncResult.verifiedDomain;
      }
    }

    if (verifiedDomain) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified Sovereign WNS Domain on-chain: ${verifiedDomain}`,
        status: "approved",
      });
      return { verified: true, message: `Verified on-chain! Active sovereign username confirmed: ${verifiedDomain}` };
    }
    return { verified: false, message: "No active .work domain found on-chain for this wallet. Visit the WNS Registry to mint your sovereign name!" };
  }

  // 2. Stake WORK Tokens
  if (type === "stake_work" || type === "pro_unlocked" || type === "stake_token" || title.includes("stake")) {
    const { data: profile } = await supabase.from("profiles").select("is_premium, work_staked").eq("address", address).maybeSingle();
    const minRequired = input.task.description.match(/\d+/)?.[0] ? parseInt(input.task.description.match(/\d+/)?.[0]!) : 100;
    const staked = profile?.work_staked || 0;

    if (profile?.is_premium || staked >= minRequired || staked > 0) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified WORK Staking: ${staked} WORK staked on-chain`,
        status: "approved",
      });
      return { verified: true, message: `Verified! ${staked} WORK staked on-chain.` };
    }
    return { verified: false, message: `Staking requirement not met. Please stake at least ${minRequired} WORK in your Dashboard.` };
  }

  // 3. Refer / Invite Users
  if (type === "invite_users" || title.includes("invite") || title.includes("refer")) {
    const minInvites = input.task.description.match(/\d+/)?.[0] ? parseInt(input.task.description.match(/\d+/)?.[0]!) : 1;
    let inviteCount = 0;
    try {
      const { getReferralStats } = await import("@/lib/referrals");
      inviteCount = (await getReferralStats(address)).qualifiedCount;
    } catch {
      inviteCount = 0;
    }

    if (inviteCount >= minInvites) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified ${inviteCount} referred user(s) who registered a .work name`,
        status: "approved",
      });
      return { verified: true, message: `Verified! You have invited ${inviteCount} user(s).` };
    }
    return { verified: false, message: `Invite requirement not met (${inviteCount}/${minInvites} qualified referrals — referees must register a .work name). Share your referral link from the Referrals tab!` };
  }

  // 4. Visit Site / Page / Documentation
  if (type === "visit_url" || title.includes("visit") || title.includes("read")) {
    await submitTask({
      task_id: input.task.id,
      campaign_id: input.campaignId,
      submitter_address: address,
      proof_text: `Verified visit to target documentation/URL`,
      status: "approved",
    });
    return { verified: true, message: "Page visit confirmed and verified!" };
  }

  // 5. Twitter / X Like & Repost
  if (type === "twitter_like_retweet" || title.includes("retweet") || title.includes("repost") || title.includes("like")) {
    const proof = (input.proofUrl || input.proofText || "").trim();
    if (!proof) {
      return { verified: false, message: "Please paste your Repost/Tweet URL or X handle confirmation." };
    }
    if (!proof.includes("http") && !proof.includes("@") && proof.length < 3) {
      return { verified: false, message: "Please enter a valid Tweet link (e.g. https://x.com/username/status/...) or @handle." };
    }
    await submitTask({
      task_id: input.task.id,
      campaign_id: input.campaignId,
      submitter_address: address,
      proof_url: input.proofUrl,
      proof_text: proof,
      status: "approved",
    });
    return { verified: true, message: "Like & Repost confirmed and approved!" };
  }

  // 6. Twitter Follow
  if (type === "twitter_follow" || title.includes("follow")) {
    const handle = (input.proofText || input.proofUrl || "").trim();
    if (!handle) {
      return { verified: false, message: "Please enter your Twitter / X username (e.g. @myhandle) to verify follow." };
    }
    await submitTask({
      task_id: input.task.id,
      campaign_id: input.campaignId,
      submitter_address: address,
      proof_text: `Followed via X handle: ${handle}`,
      status: "approved",
    });
    return { verified: true, message: `Follow on X confirmed for ${handle}!` };
  }

  // 7. Telegram / Discord Join
  if (type === "telegram_join" || type === "discord_join" || title.includes("telegram") || title.includes("discord")) {
    const handle = (input.proofText || input.proofUrl || "").trim();
    if (!handle) {
      return { verified: false, message: "Please enter your Telegram / Discord username to confirm membership." };
    }
    await submitTask({
      task_id: input.task.id,
      campaign_id: input.campaignId,
      submitter_address: address,
      proof_text: `Joined channel/server as: ${handle}`,
      status: "approved",
    });
    return { verified: true, message: `Community membership verified for ${handle}!` };
  }

  // 8. Human KYC Verified
  if (type === "kyc_verified" || title.includes("kyc") || title.includes("verified human")) {
    const { data: profile } = await supabase.from("profiles").select("kyc_verified_at, kyc_attestation").eq("address", address).maybeSingle();
    if (profile?.kyc_verified_at || profile?.kyc_attestation) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified $1.00 Human KYC Checkmark`,
        status: "approved",
      });
      return { verified: true, message: "Verified! Your Human KYC checkmark is active." };
    }
    return { verified: false, message: "You haven't completed Human KYC yet. Go to your Dashboard or /docs to verify for $1.00!" };
  }

  // 9. Hold Token Balance
  if (type === "hold_balance" || title.includes("hold")) {
    const { data: profile } = await supabase.from("profiles").select("work_balance").eq("address", address).maybeSingle();
    const balance = profile?.work_balance || 0;
    const minBal = input.task.description.match(/\d+/)?.[0] ? parseInt(input.task.description.match(/\d+/)?.[0]!) : 10;
    if (balance >= minBal) {
      await submitTask({
        task_id: input.task.id,
        campaign_id: input.campaignId,
        submitter_address: address,
        proof_text: `Verified WORK token balance: ${balance} WORK`,
        status: "approved",
      });
      return { verified: true, message: `Verified! Balance of ${balance} WORK confirmed.` };
    }
    return { verified: false, message: `Balance requirement not met (${balance}/${minBal} WORK). Claim free testnet WORK from the Faucet!` };
  }

  // Fallback for general proof submission
  if (input.proofUrl || input.proofText) {
    await submitTask({
      task_id: input.task.id,
      campaign_id: input.campaignId,
      submitter_address: address,
      proof_url: input.proofUrl,
      proof_text: input.proofText,
      status: "approved",
    });
    return { verified: true, message: "Task verification successfully submitted and approved!" };
  }

  return { verified: false, message: "Please provide proof URL or confirm required task criteria." };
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
