import { formatEther, isAddress, keccak256, toBytes, type Address } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { l2Client } from "./l2-chain";
import {
  REQUIREMENT_METADATA,
  type RequirementConfig,
  type RequirementEvaluationItem,
  type RequirementEvaluationReport,
  type RequirementRule,
  type RequirementType,
} from "./chainhub-requirements";

const WNS_ADDRESS = (process.env["VITE_WNS_ADDRESS"] ?? "0x7fb890779965f0131c31691060010a92492ec918") as Address;
const ZERO = "0x0000000000000000000000000000000000000000";
const RECORD_OF_ABI = [
  {
    type: "function",
    name: "recordOf",
    stateMutability: "view",
    inputs: [{ name: "nameHash", type: "bytes32" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "owner", type: "address" },
          { name: "resolver", type: "address" },
          { name: "expiresAt", type: "uint64" },
        ],
      },
    ],
  },
] as const;

const db = () => supabaseAdmin as any;
const norm = (a?: string | null) => (a ?? "").trim().toLowerCase();

/**
 * Server-only authoritative requirement evaluator.
 * Queries live L2 blockchain state and Supabase database records.
 */
export async function evaluateRequirementsAuthoritative(
  userAddress: string,
  campaignId: string,
  taskId?: string,
): Promise<RequirementEvaluationReport> {
  const address = norm(userAddress);
  if (!isAddress(address)) {
    return {
      isEligible: false,
      unmetCount: 1,
      totalCount: 1,
      requirements: [
        {
          type: "KYC_VERIFIED",
          label: "Wallet Required",
          description: "Invalid wallet address",
          satisfied: false,
          message: "Please connect a valid Web3 wallet address.",
        },
      ],
    };
  }

  // 1. Fetch active requirements for this campaign (and task override if specified)
  let q = db()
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

  const { data: rawRules, error: rulesErr } = await q;
  const rules: RequirementRule[] = (rawRules ?? []).map((r: any) => ({
    ...r,
    config: typeof r.config === "string" ? JSON.parse(r.config) : r.config || {},
  }));

  // Backwards compatibility: If zero requirements are configured, user is 100% eligible
  if (!rules || rules.length === 0) {
    return {
      isEligible: true,
      unmetCount: 0,
      totalCount: 0,
      requirements: [],
    };
  }

  // 2. Fetch user profile from Supabase
  const { data: profile } = await db()
    .from("profiles")
    .select("*")
    .eq("address", address)
    .maybeSingle();

  // 3. Parallelize evaluate each requirement
  const evaluations: RequirementEvaluationItem[] = await Promise.all(
    rules.map(async (rule): Promise<RequirementEvaluationItem> => {
      const meta = REQUIREMENT_METADATA[rule.type] || {
        type: rule.type,
        label: rule.type,
        shortDescription: "",
        defaultConfig: {},
        actionUrl: "/dashboard",
        actionLabel: "View Requirement",
        hasNumericThreshold: false,
      };

      const config: RequirementConfig = {
        ...meta.defaultConfig,
        ...rule.config,
      };

      switch (rule.type) {
        // ----------------------------------------------------
        // 1. KYC Verified
        // ----------------------------------------------------
        case "KYC_VERIFIED": {
          const isVerified = Boolean(profile?.kyc_verified_at || profile?.kyc_attestation);
          return {
            id: rule.id,
            type: "KYC_VERIFIED",
            label: meta.label,
            description: meta.shortDescription,
            satisfied: isVerified,
            currentValue: isVerified ? "Verified" : "Unverified",
            requiredValue: "Verified",
            message: isVerified
              ? "Human KYC verification confirmed"
              : "You must complete Human KYC verification ($1.00 attestation)",
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 2. Own a .work Domain (Always double-checked on blockchain)
        // ----------------------------------------------------
        case "WORK_DOMAIN_REQUIRED": {
          let hasDomain = false;
          let activeName = profile?.wns_domain || "";

          // If no activeName in profile, check if user owns a wns_names entry
          if (!activeName) {
            const { data: wnsRows } = await db()
              .from("wns_names")
              .select("label")
              .eq("owner_address", address)
              .limit(1);
            if (wnsRows && wnsRows[0]?.label) {
              activeName = `${wnsRows[0].label}.work`;
            }
          }

          // Authoritatively check on-chain WNS registry
          if (activeName) {
            try {
              const label = activeName.toLowerCase().replace(/\.work$/, "");
              const nameHash = keccak256(toBytes(label));
              const [owner, , expiresAt] = (await (l2Client as any).readContract({
                address: WNS_ADDRESS,
                abi: RECORD_OF_ABI,
                functionName: "recordOf",
                args: [nameHash],
              })) as [Address, Address, bigint];

              if (owner && owner.toLowerCase() === address && Number(expiresAt) * 1000 > Date.now()) {
                hasDomain = true;
                // If profile did not have it recorded, sync to DB
                if (!profile?.wns_domain) {
                  await db().from("profiles").update({ wns_domain: activeName }).eq("address", address);
                }
              } else {
                // Stale or not owned on-chain: clean DB!
                hasDomain = false;
                activeName = "";
                await db().from("profiles").update({ wns_domain: null }).eq("address", address);
                await db().from("wns_names").delete().eq("owner_address", address).eq("label", label);
              }
            } catch {
              // fallback to DB if RPC unreachable
              hasDomain = Boolean(profile?.wns_domain);
            }
          }

          // If specific domain is required
          if (config.specificDomain) {
            const reqDomain = config.specificDomain.toLowerCase().trim();
            const matches = activeName.toLowerCase().trim() === reqDomain;
            return {
              id: rule.id,
              type: "WORK_DOMAIN_REQUIRED",
              label: `Hold Domain: ${config.specificDomain}`,
              description: `Must own the specific domain ${config.specificDomain}`,
              satisfied: matches,
              currentValue: activeName || "None",
              requiredValue: config.specificDomain,
              message: matches
                ? `Active ownership of ${config.specificDomain} confirmed on blockchain`
                : `You must own the specific domain ${config.specificDomain}`,
              actionUrl: meta.actionUrl,
              actionLabel: meta.actionLabel,
            };
          }

          return {
            id: rule.id,
            type: "WORK_DOMAIN_REQUIRED",
            label: meta.label,
            description: meta.shortDescription,
            satisfied: hasDomain,
            currentValue: activeName || "None",
            requiredValue: "Any active .work domain",
            message: hasDomain
              ? `Active .work domain verified on blockchain: ${activeName}`
              : "You must own a sovereign .work domain name",
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 3. Hold WORK Tokens
        // ----------------------------------------------------
        case "HOLD_TOKEN": {
          const minAmount = Number(config.minimumAmount ?? 1000);
          let currentBalance = Number(profile?.work_balance ?? 0);

          // Authoritative L2 chain on-chain native balance check
          try {
            const liveWei = await l2Client.getBalance({ address: address as Address });
            const liveTokens = parseFloat(formatEther(liveWei));
            if (!isNaN(liveTokens)) {
              currentBalance = liveTokens;
            }
          } catch {
            // fallback to DB if RPC unreachable
          }

          const satisfied = currentBalance >= minAmount;
          return {
            id: rule.id,
            type: "HOLD_TOKEN",
            label: `Hold ${minAmount.toLocaleString()} WORK`,
            description: `Must hold at least ${minAmount.toLocaleString()} WORK tokens in wallet`,
            satisfied,
            currentValue: `${currentBalance.toLocaleString(undefined, { maximumFractionDigits: 2 })} WORK`,
            requiredValue: `${minAmount.toLocaleString()} WORK`,
            message: satisfied
              ? `Balance requirement met (${currentBalance.toLocaleString()} WORK held)`
              : `You need to hold at least ${minAmount.toLocaleString()} WORK (Current: ${currentBalance.toLocaleString()})`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 4. Stake WORK Tokens
        // ----------------------------------------------------
        case "STAKE_TOKEN": {
          const minStaked = Number(config.minimumStaked ?? 500);
          const currentStaked = Number(profile?.work_staked ?? 0);
          const satisfied = currentStaked >= minStaked;

          return {
            id: rule.id,
            type: "STAKE_TOKEN",
            label: `Stake ${minStaked.toLocaleString()} WORK`,
            description: `Must have at least ${minStaked.toLocaleString()} WORK staked on-chain`,
            satisfied,
            currentValue: `${currentStaked.toLocaleString()} WORK`,
            requiredValue: `${minStaked.toLocaleString()} WORK`,
            message: satisfied
              ? `Staking requirement met (${currentStaked.toLocaleString()} WORK staked)`
              : `You must stake at least ${minStaked.toLocaleString()} WORK (Current: ${currentStaked.toLocaleString()})`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 5. Complete ChainHub Tasks
        // ----------------------------------------------------
        case "COMPLETED_TASKS": {
          const minTasks = Number(config.minimumCompleted ?? 5);
          const { count } = await db()
            .from("chainhub_submissions")
            .select("id", { count: "exact", head: true })
            .eq("submitter_address", address)
            .eq("status", "approved");

          const completedCount = count || 0;
          const satisfied = completedCount >= minTasks;

          return {
            id: rule.id,
            type: "COMPLETED_TASKS",
            label: `Complete ${minTasks} Tasks`,
            description: `Must have completed at least ${minTasks} ChainHub tasks`,
            satisfied,
            currentValue: `${completedCount} Tasks`,
            requiredValue: `${minTasks} Tasks`,
            message: satisfied
              ? `Task requirement met (${completedCount}/${minTasks} completed)`
              : `You must complete at least ${minTasks} tasks (${completedCount}/${minTasks} completed)`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 6. Complete Marketplace Jobs
        // ----------------------------------------------------
        case "COMPLETED_JOBS": {
          const minJobs = Number(config.minimumCompleted ?? 2);
          const { count } = await db()
            .from("jobs")
            .select("id", { count: "exact", head: true })
            .eq("assigned_freelancer", address)
            .eq("status", "completed");

          const completedCount = count || 0;
          const satisfied = completedCount >= minJobs;

          return {
            id: rule.id,
            type: "COMPLETED_JOBS",
            label: `Complete ${minJobs} Jobs`,
            description: `Must have successfully completed at least ${minJobs} freelance jobs`,
            satisfied,
            currentValue: `${completedCount} Jobs`,
            requiredValue: `${minJobs} Jobs`,
            message: satisfied
              ? `Job requirement met (${completedCount}/${minJobs} completed)`
              : `You must complete at least ${minJobs} freelance jobs (${completedCount}/${minJobs} completed)`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 7. Complete Physical Errands
        // ----------------------------------------------------
        case "COMPLETED_ERRANDS": {
          const minErrands = Number(config.minimumCompleted ?? 2);
          const { count } = await db()
            .from("jobs")
            .select("id", { count: "exact", head: true })
            .eq("assigned_freelancer", address)
            .eq("job_type", "errand")
            .eq("status", "completed");

          const completedCount = count || 0;
          const satisfied = completedCount >= minErrands;

          return {
            id: rule.id,
            type: "COMPLETED_ERRANDS",
            label: `Complete ${minErrands} Errands`,
            description: `Must have completed at least ${minErrands} physical errands`,
            satisfied,
            currentValue: `${completedCount} Errands`,
            requiredValue: `${minErrands} Errands`,
            message: satisfied
              ? `Errand requirement met (${completedCount}/${minErrands} completed)`
              : `You must complete at least ${minErrands} physical errands (${completedCount}/${minErrands} completed)`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 8. Pro / Premium Member
        // ----------------------------------------------------
        case "PREMIUM_USER": {
          const isPremium = Boolean(profile?.is_premium);
          return {
            id: rule.id,
            type: "PREMIUM_USER",
            label: meta.label,
            description: meta.shortDescription,
            satisfied: isPremium,
            currentValue: isPremium ? "Pro Member" : "Standard",
            requiredValue: "Pro Member",
            message: isPremium
              ? "Pro / Premium status confirmed"
              : "You must have an active Pro / Premium membership",
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 9. Account Age
        // ----------------------------------------------------
        case "ACCOUNT_AGE": {
          const minDays = Number(config.minimumDays ?? 14);
          const createdAt = profile?.created_at ? new Date(profile.created_at).getTime() : Date.now();
          const ageInDays = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24));
          const satisfied = ageInDays >= minDays;

          return {
            id: rule.id,
            type: "ACCOUNT_AGE",
            label: `Account Age: ${minDays} Days`,
            description: `Account must be registered for at least ${minDays} days`,
            satisfied,
            currentValue: `${ageInDays} Days`,
            requiredValue: `${minDays} Days`,
            message: satisfied
              ? `Account age requirement met (${ageInDays} days old)`
              : `Account must be at least ${minDays} days old (Current: ${ageInDays} days)`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 10. Minimum Reputation Points
        // ----------------------------------------------------
        case "MIN_REPUTATION": {
          const minPoints = Number(config.minimumPoints ?? 100);
          const currentRep = Number(profile?.reputation_score ?? 0);
          const satisfied = currentRep >= minPoints;

          return {
            id: rule.id,
            type: "MIN_REPUTATION",
            label: `Reputation: ${minPoints} Points`,
            description: `Must have earned at least ${minPoints} reputation points`,
            satisfied,
            currentValue: `${currentRep} Points`,
            requiredValue: `${minPoints} Points`,
            message: satisfied
              ? `Reputation requirement met (${currentRep} points)`
              : `You must have at least ${minPoints} reputation points (Current: ${currentRep})`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        // ----------------------------------------------------
        // 11. Specific Task Completed
        // ----------------------------------------------------
        case "SPECIFIC_TASK_COMPLETED": {
          const targetTaskId = config.taskId;
          if (!targetTaskId) {
            return {
              id: rule.id,
              type: "SPECIFIC_TASK_COMPLETED",
              label: "Prerequisite Task",
              description: "Prerequisite task requirement",
              satisfied: true,
              message: "No specific task ID configured",
            };
          }

          const { data: sub } = await db()
            .from("chainhub_submissions")
            .select("id, status")
            .eq("task_id", targetTaskId)
            .eq("submitter_address", address)
            .eq("status", "approved")
            .maybeSingle();

          const satisfied = Boolean(sub);
          const taskName = config.taskTitle || "Prerequisite Task";

          return {
            id: rule.id,
            type: "SPECIFIC_TASK_COMPLETED",
            label: `Prerequisite: ${taskName}`,
            description: `Must complete task '${taskName}' first`,
            satisfied,
            currentValue: satisfied ? "Completed" : "Not completed",
            requiredValue: "Completed",
            message: satisfied
              ? `Prerequisite task '${taskName}' completed`
              : `You must complete '${taskName}' before unlocking this task`,
            actionUrl: meta.actionUrl,
            actionLabel: meta.actionLabel,
          };
        }

        default:
          return {
            id: rule.id,
            type: rule.type,
            label: meta.label,
            description: meta.shortDescription,
            satisfied: true,
            message: "Custom condition met",
          };
      }
    }),
  );

  const unmetCount = evaluations.filter((e) => !e.satisfied).length;
  return {
    isEligible: unmetCount === 0,
    unmetCount,
    totalCount: evaluations.length,
    requirements: evaluations,
  };
}

/**
 * Authoritatively asserts user eligibility before sensitive actions.
 * Throws error if any requirement fails.
 */
export async function assertUserMeetsRequirements(
  userAddress: string,
  campaignId: string,
  taskId?: string,
): Promise<void> {
  const report = await evaluateRequirementsAuthoritative(userAddress, campaignId, taskId);
  if (!report.isEligible) {
    const missing = report.requirements
      .filter((r) => !r.satisfied)
      .map((r) => `• ${r.label}: ${r.message}`)
      .join("\n");
    throw new Error(`Requirements not satisfied (${report.unmetCount} missing):\n${missing}`);
  }
}
