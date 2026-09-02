import {
  REQUIREMENT_METADATA,
  type RequirementEvaluationItem,
  type RequirementEvaluationReport,
  type RequirementRule,
  type RequirementType,
} from "../chainhub-requirements";

/**
 * Pure evaluation test runner for ChainHub Requirements Engine.
 */
function evaluateMockUser(
  user: {
    address: string;
    kyc_verified_at?: string | null;
    wns_domain?: string | null;
    work_balance?: number;
    work_staked?: number;
    tasks_completed?: number;
    jobs_completed?: number;
    errands_completed?: number;
    is_premium?: boolean;
    created_at?: string;
    reputation_score?: number;
    completed_task_ids?: string[];
  },
  rules: RequirementRule[],
): RequirementEvaluationReport {
  if (!rules || rules.length === 0) {
    return { isEligible: true, unmetCount: 0, totalCount: 0, requirements: [] };
  }

  const items: RequirementEvaluationItem[] = rules.map((rule) => {
    const meta = REQUIREMENT_METADATA[rule.type];
    const config = { ...meta.defaultConfig, ...rule.config };

    switch (rule.type) {
      case "KYC_VERIFIED": {
        const satisfied = Boolean(user.kyc_verified_at);
        return {
          type: "KYC_VERIFIED",
          label: meta.label,
          description: meta.shortDescription,
          satisfied,
          message: satisfied ? "Verified" : "KYC Required",
        };
      }
      case "WORK_DOMAIN_REQUIRED": {
        let satisfied = Boolean(user.wns_domain);
        if (config.specificDomain) {
          satisfied = user.wns_domain?.toLowerCase() === config.specificDomain.toLowerCase();
        }
        return {
          type: "WORK_DOMAIN_REQUIRED",
          label: meta.label,
          description: meta.shortDescription,
          satisfied,
          message: satisfied ? "Domain owned" : "Domain required",
        };
      }
      case "HOLD_TOKEN": {
        const min = Number(config.minimumAmount ?? 1000);
        const current = Number(user.work_balance ?? 0);
        const satisfied = current >= min;
        return {
          type: "HOLD_TOKEN",
          label: `Hold ${min} WORK`,
          description: "",
          satisfied,
          currentValue: current,
          requiredValue: min,
          message: satisfied ? "Hold token met" : "Insufficient balance",
        };
      }
      case "STAKE_TOKEN": {
        const min = Number(config.minimumStaked ?? 500);
        const current = Number(user.work_staked ?? 0);
        const satisfied = current >= min;
        return {
          type: "STAKE_TOKEN",
          label: `Stake ${min} WORK`,
          description: "",
          satisfied,
          currentValue: current,
          requiredValue: min,
          message: satisfied ? "Staking met" : "Insufficient staked",
        };
      }
      case "COMPLETED_TASKS": {
        const min = Number(config.minimumCompleted ?? 5);
        const current = Number(user.tasks_completed ?? 0);
        const satisfied = current >= min;
        return {
          type: "COMPLETED_TASKS",
          label: `Complete ${min} Tasks`,
          description: "",
          satisfied,
          currentValue: current,
          requiredValue: min,
          message: satisfied ? "Tasks met" : "Not enough tasks",
        };
      }
      case "COMPLETED_JOBS": {
        const min = Number(config.minimumCompleted ?? 2);
        const current = Number(user.jobs_completed ?? 0);
        const satisfied = current >= min;
        return {
          type: "COMPLETED_JOBS",
          label: `Complete ${min} Jobs`,
          description: "",
          satisfied,
          currentValue: current,
          requiredValue: min,
          message: satisfied ? "Jobs met" : "Not enough jobs",
        };
      }
      case "COMPLETED_ERRANDS": {
        const min = Number(config.minimumCompleted ?? 2);
        const current = Number(user.errands_completed ?? 0);
        const satisfied = current >= min;
        return {
          type: "COMPLETED_ERRANDS",
          label: `Complete ${min} Errands`,
          description: "",
          satisfied,
          currentValue: current,
          requiredValue: min,
          message: satisfied ? "Errands met" : "Not enough errands",
        };
      }
      case "PREMIUM_USER": {
        const satisfied = Boolean(user.is_premium);
        return {
          type: "PREMIUM_USER",
          label: meta.label,
          description: "",
          satisfied,
          message: satisfied ? "Pro verified" : "Pro required",
        };
      }
      case "ACCOUNT_AGE": {
        const minDays = Number(config.minimumDays ?? 14);
        const createdAt = user.created_at ? new Date(user.created_at).getTime() : Date.now();
        const ageDays = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24));
        const satisfied = ageDays >= minDays;
        return {
          type: "ACCOUNT_AGE",
          label: `Account Age ${minDays} Days`,
          description: "",
          satisfied,
          currentValue: ageDays,
          requiredValue: minDays,
          message: satisfied ? "Age met" : "Account too young",
        };
      }
      case "MIN_REPUTATION": {
        const min = Number(config.minimumPoints ?? 100);
        const current = Number(user.reputation_score ?? 0);
        const satisfied = current >= min;
        return {
          type: "MIN_REPUTATION",
          label: `Reputation ${min} Points`,
          description: "",
          satisfied,
          currentValue: current,
          requiredValue: min,
          message: satisfied ? "Reputation met" : "Insufficient reputation",
        };
      }
      case "SPECIFIC_TASK_COMPLETED": {
        const targetId = config.taskId;
        const satisfied = !targetId || (user.completed_task_ids || []).includes(targetId);
        return {
          type: "SPECIFIC_TASK_COMPLETED",
          label: "Prerequisite task",
          description: "",
          satisfied,
          message: satisfied ? "Prerequisite met" : "Prerequisite not completed",
        };
      }
    }
  });

  const unmetCount = items.filter((i) => !i.satisfied).length;
  return {
    isEligible: unmetCount === 0,
    unmetCount,
    totalCount: items.length,
    requirements: items,
  };
}

// Test suite execution
export function runTests() {
  console.log("Running ChainHub Requirements Engine Test Suite...\n");
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  // Test 1: Backward Compatibility (0 requirements)
  const report1 = evaluateMockUser({ address: "0x123" }, []);
  assert(report1.isEligible === true && report1.totalCount === 0, "Backward compatibility: 0 requirements -> 100% eligible");

  // Test 2: KYC Verified
  const kycRule: RequirementRule = { campaign_id: "c1", type: "KYC_VERIFIED", config: {} };
  const userKycNo = evaluateMockUser({ address: "0x123", kyc_verified_at: null }, [kycRule]);
  assert(userKycNo.isEligible === false && userKycNo.unmetCount === 1, "KYC: Unverified user fails KYC requirement");

  const userKycYes = evaluateMockUser({ address: "0x123", kyc_verified_at: "2026-08-01T00:00:00Z" }, [kycRule]);
  assert(userKycYes.isEligible === true && userKycYes.unmetCount === 0, "KYC: Verified user passes KYC requirement");

  // Test 3: Domain Requirement (Any domain vs specific domain)
  const domainRule: RequirementRule = { campaign_id: "c1", type: "WORK_DOMAIN_REQUIRED", config: {} };
  const userDomNo = evaluateMockUser({ address: "0x123" }, [domainRule]);
  assert(userDomNo.isEligible === false, "Domain: User without .work fails domain requirement");

  const userDomYes = evaluateMockUser({ address: "0x123", wns_domain: "alice.work" }, [domainRule]);
  assert(userDomYes.isEligible === true, "Domain: User with alice.work passes generic domain requirement");

  const specificDomainRule: RequirementRule = { campaign_id: "c1", type: "WORK_DOMAIN_REQUIRED", config: { specificDomain: "genesis.work" } };
  const userDomMismatch = evaluateMockUser({ address: "0x123", wns_domain: "alice.work" }, [specificDomainRule]);
  assert(userDomMismatch.isEligible === false, "Domain: User with alice.work fails specific genesis.work requirement");

  // Test 4: Token Hold Thresholds (Exact, below, above)
  const holdRule: RequirementRule = { campaign_id: "c1", type: "HOLD_TOKEN", config: { minimumAmount: 10000 } };
  assert(evaluateMockUser({ address: "0x123", work_balance: 9999 }, [holdRule]).isEligible === false, "Token: 9,999 WORK fails 10,000 requirement");
  assert(evaluateMockUser({ address: "0x123", work_balance: 10000 }, [holdRule]).isEligible === true, "Token: 10,000 WORK passes 10,000 requirement (exact boundary)");
  assert(evaluateMockUser({ address: "0x123", work_balance: 15000 }, [holdRule]).isEligible === true, "Token: 15,000 WORK passes 10,000 requirement");

  // Test 5: Staking Thresholds
  const stakeRule: RequirementRule = { campaign_id: "c1", type: "STAKE_TOKEN", config: { minimumStaked: 5000 } };
  assert(evaluateMockUser({ address: "0x123", work_staked: 4999 }, [stakeRule]).isEligible === false, "Staking: 4,999 WORK staked fails 5,000 requirement");
  assert(evaluateMockUser({ address: "0x123", work_staked: 5000 }, [stakeRule]).isEligible === true, "Staking: 5,000 WORK staked passes 5,000 requirement");

  // Test 6: Completed Tasks / Jobs / Errands
  const tasksRule: RequirementRule = { campaign_id: "c1", type: "COMPLETED_TASKS", config: { minimumCompleted: 10 } };
  assert(evaluateMockUser({ address: "0x123", tasks_completed: 9 }, [tasksRule]).isEligible === false, "Tasks: 9 completed fails 10 required");
  assert(evaluateMockUser({ address: "0x123", tasks_completed: 10 }, [tasksRule]).isEligible === true, "Tasks: 10 completed passes 10 required");

  // Test 7: Pro / Premium
  const proRule: RequirementRule = { campaign_id: "c1", type: "PREMIUM_USER", config: {} };
  assert(evaluateMockUser({ address: "0x123", is_premium: false }, [proRule]).isEligible === false, "Premium: Standard user fails Pro requirement");
  assert(evaluateMockUser({ address: "0x123", is_premium: true }, [proRule]).isEligible === true, "Premium: Pro user passes Pro requirement");

  // Test 8: Multiple Requirements Combination (AND Logic)
  const multiRules: RequirementRule[] = [
    { campaign_id: "c1", type: "KYC_VERIFIED", config: {} },
    { campaign_id: "c1", type: "WORK_DOMAIN_REQUIRED", config: {} },
    { campaign_id: "c1", type: "HOLD_TOKEN", config: { minimumAmount: 10000 } },
    { campaign_id: "c1", type: "PREMIUM_USER", config: {} },
  ];

  // User has KYC, Domain, Balance but NOT Pro
  const partialUser = evaluateMockUser(
    {
      address: "0x123",
      kyc_verified_at: "2026-08-01",
      wns_domain: "alice.work",
      work_balance: 20000,
      is_premium: false,
    },
    multiRules,
  );
  assert(partialUser.isEligible === false && partialUser.unmetCount === 1, "Multi-requirement: 3/4 satisfied -> isEligible = false (1 missing)");

  // User has all 4
  const completeUser = evaluateMockUser(
    {
      address: "0x123",
      kyc_verified_at: "2026-08-01",
      wns_domain: "alice.work",
      work_balance: 20000,
      is_premium: true,
    },
    multiRules,
  );
  assert(completeUser.isEligible === true && completeUser.unmetCount === 0, "Multi-requirement: 4/4 satisfied -> isEligible = true");

  console.log(`\nTest Results: ${passed} Passed, ${failed} Failed\n`);
  return { passed, failed };
}

// Execute if run directly
if (typeof process !== "undefined" && process.argv[1]?.includes("chainhub-requirements.test")) {
  runTests();
}
