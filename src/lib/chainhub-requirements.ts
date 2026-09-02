import { supabase } from "@/integrations/supabase/client";

export type RequirementType =
  | "KYC_VERIFIED"
  | "WORK_DOMAIN_REQUIRED"
  | "HOLD_TOKEN"
  | "STAKE_TOKEN"
  | "COMPLETED_TASKS"
  | "COMPLETED_JOBS"
  | "COMPLETED_ERRANDS"
  | "PREMIUM_USER"
  | "ACCOUNT_AGE"
  | "MIN_REPUTATION"
  | "SPECIFIC_TASK_COMPLETED";

export interface RequirementConfig {
  token?: string;
  minimumAmount?: number;
  minimumStaked?: number;
  minimumCompleted?: number;
  minimumDays?: number;
  minimumPoints?: number;
  specificDomain?: string;
  taskId?: string;
  taskTitle?: string;
  [key: string]: unknown;
}

export interface RequirementRule {
  id?: string;
  campaign_id: string;
  task_id?: string | null;
  type: RequirementType;
  config: RequirementConfig;
  operator?: "AND" | "OR";
  is_active?: boolean;
  order_index?: number;
  created_at?: string;
  updated_at?: string;
}

export interface RequirementEvaluationItem {
  id?: string;
  type: RequirementType;
  label: string;
  description: string;
  satisfied: boolean;
  currentValue?: string | number | boolean;
  requiredValue?: string | number | boolean;
  message: string;
  actionUrl?: string;
  actionLabel?: string;
}

export interface RequirementEvaluationReport {
  isEligible: boolean;
  unmetCount: number;
  totalCount: number;
  requirements: RequirementEvaluationItem[];
}

export interface RequirementMeta {
  type: RequirementType;
  label: string;
  shortDescription: string;
  defaultConfig: RequirementConfig;
  actionUrl: string;
  actionLabel: string;
  hasNumericThreshold: boolean;
  thresholdField?: keyof RequirementConfig;
  thresholdLabel?: string;
  thresholdUnit?: string;
}

export const REQUIREMENT_METADATA: Record<RequirementType, RequirementMeta> = {
  KYC_VERIFIED: {
    type: "KYC_VERIFIED",
    label: "Human KYC Verification",
    shortDescription: "Must have verified human identity checkmark ($1.00 attestation)",
    defaultConfig: {},
    actionUrl: "/dashboard/verification",
    actionLabel: "Verify KYC",
    hasNumericThreshold: false,
  },
  WORK_DOMAIN_REQUIRED: {
    type: "WORK_DOMAIN_REQUIRED",
    label: "Own a .work Domain",
    shortDescription: "Must hold an active sovereign .work WNS domain name",
    defaultConfig: { specificDomain: "" },
    actionUrl: "/dashboard/names",
    actionLabel: "Get .work Domain",
    hasNumericThreshold: false,
  },
  HOLD_TOKEN: {
    type: "HOLD_TOKEN",
    label: "Hold WORK Tokens",
    shortDescription: "Must hold minimum balance of native WORK tokens in wallet",
    defaultConfig: { token: "WORK", minimumAmount: 1000 },
    actionUrl: "/get-work",
    actionLabel: "Get WORK",
    hasNumericThreshold: true,
    thresholdField: "minimumAmount",
    thresholdLabel: "Minimum Balance",
    thresholdUnit: "WORK",
  },
  STAKE_TOKEN: {
    type: "STAKE_TOKEN",
    label: "Stake WORK Tokens",
    shortDescription: "Must have minimum WORK tokens actively staked on-chain",
    defaultConfig: { token: "WORK", minimumStaked: 500 },
    actionUrl: "/dashboard/staking",
    actionLabel: "Stake WORK",
    hasNumericThreshold: true,
    thresholdField: "minimumStaked",
    thresholdLabel: "Minimum Staked",
    thresholdUnit: "WORK",
  },
  COMPLETED_TASKS: {
    type: "COMPLETED_TASKS",
    label: "Complete ChainHub Tasks",
    shortDescription: "Must have completed and approved ChainHub tasks",
    defaultConfig: { minimumCompleted: 5 },
    actionUrl: "/chainhub",
    actionLabel: "Explore Tasks",
    hasNumericThreshold: true,
    thresholdField: "minimumCompleted",
    thresholdLabel: "Tasks Required",
    thresholdUnit: "Tasks",
  },
  COMPLETED_JOBS: {
    type: "COMPLETED_JOBS",
    label: "Complete Marketplace Jobs",
    shortDescription: "Must have completed freelance contracts on WorkChain",
    defaultConfig: { minimumCompleted: 2 },
    actionUrl: "/jobs",
    actionLabel: "Browse Jobs",
    hasNumericThreshold: true,
    thresholdField: "minimumCompleted",
    thresholdLabel: "Jobs Required",
    thresholdUnit: "Jobs",
  },
  COMPLETED_ERRANDS: {
    type: "COMPLETED_ERRANDS",
    label: "Complete Physical Errands",
    shortDescription: "Must have completed physical errand tasks on WorkChain",
    defaultConfig: { minimumCompleted: 2 },
    actionUrl: "/errands",
    actionLabel: "View Errands",
    hasNumericThreshold: true,
    thresholdField: "minimumCompleted",
    thresholdLabel: "Errands Required",
    thresholdUnit: "Errands",
  },
  PREMIUM_USER: {
    type: "PREMIUM_USER",
    label: "Pro / Premium Membership",
    shortDescription: "Must have an active Pro / Premium membership tier",
    defaultConfig: {},
    actionUrl: "/dashboard/profile",
    actionLabel: "Upgrade to Pro",
    hasNumericThreshold: false,
  },
  ACCOUNT_AGE: {
    type: "ACCOUNT_AGE",
    label: "Account Age Requirement",
    shortDescription: "Account must be registered for a minimum number of days",
    defaultConfig: { minimumDays: 14 },
    actionUrl: "/dashboard",
    actionLabel: "View Account",
    hasNumericThreshold: true,
    thresholdField: "minimumDays",
    thresholdLabel: "Minimum Age",
    thresholdUnit: "Days",
  },
  MIN_REPUTATION: {
    type: "MIN_REPUTATION",
    label: "Minimum Reputation Points",
    shortDescription: "Must have earned a minimum reputation score",
    defaultConfig: { minimumPoints: 100 },
    actionUrl: "/dashboard/reputation",
    actionLabel: "Earn Reputation",
    hasNumericThreshold: true,
    thresholdField: "minimumPoints",
    thresholdLabel: "Minimum Points",
    thresholdUnit: "Points",
  },
  SPECIFIC_TASK_COMPLETED: {
    type: "SPECIFIC_TASK_COMPLETED",
    label: "Prerequisite Task Completed",
    shortDescription: "Must have already completed a specific previous task",
    defaultConfig: { taskId: "", taskTitle: "" },
    actionUrl: "/chainhub",
    actionLabel: "Find Task",
    hasNumericThreshold: false,
  },
};

/** List all active requirements for a campaign or task */
export async function listCampaignRequirements(
  campaignId: string,
  taskId?: string,
): Promise<RequirementRule[]> {
  let q = supabase
    .from("chainhub_requirements")
    .select("*")
    .eq("campaign_id", campaignId)
    .eq("is_active", true)
    .order("order_index", { ascending: true });

  if (taskId) {
    q = q.or(`task_id.is.null,task_id.eq.${taskId}`);
  } else {
    q = q.is("task_id", null);
  }

  const { data, error } = await (q as any);
  if (error) {
    console.warn("Could not fetch requirements (table may not exist yet):", error.message);
    return [];
  }
  return (data ?? []).map((r: any) => ({
    ...r,
    config: typeof r.config === "string" ? JSON.parse(r.config) : r.config || {},
  }));
}

/** Save or update requirements for a campaign (Admin / Owner) */
export async function saveRequirementsForCampaign(
  campaignId: string,
  requirements: Array<Omit<RequirementRule, "campaign_id">>,
): Promise<void> {
  // Delete existing campaign-level requirements
  await (supabase as any)
    .from("chainhub_requirements")
    .delete()
    .eq("campaign_id", campaignId)
    .is("task_id", null);

  if (requirements.length === 0) return;

  const rows = requirements.map((r, idx) => ({
    campaign_id: campaignId,
    task_id: r.task_id || null,
    type: r.type,
    config: r.config || {},
    operator: r.operator || "AND",
    is_active: r.is_active ?? true,
    order_index: idx,
  }));

  const { error } = await (supabase as any).from("chainhub_requirements").insert(rows);
  if (error) throw error;
}
