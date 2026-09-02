import { createServerFn } from "@tanstack/react-start";
import type { RequirementRule } from "./chainhub-requirements";

export const evaluateCampaignRequirements = createServerFn({ method: "POST" })
  .inputValidator((data: { userAddress: string; campaignId: string; taskId?: string }) => data)
  .handler(async ({ data }) => {
    const { evaluateRequirementsAuthoritative } = await import("./chainhub-requirements.server");
    return evaluateRequirementsAuthoritative(data.userAddress, data.campaignId, data.taskId);
  });

export const saveCampaignRequirements = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      campaignId: string;
      requirements: Array<Omit<RequirementRule, "campaign_id">>;
    }) => data,
  )
  .handler(async ({ data }) => {
    const { saveRequirementsForCampaign } = await import("./chainhub-requirements");
    return saveRequirementsForCampaign(data.campaignId, data.requirements);
  });

export const assertCampaignRequirements = createServerFn({ method: "POST" })
  .inputValidator((data: { userAddress: string; campaignId: string; taskId?: string }) => data)
  .handler(async ({ data }) => {
    const { assertUserMeetsRequirements } = await import("./chainhub-requirements.server");
    return assertUserMeetsRequirements(data.userAddress, data.campaignId, data.taskId);
  });
