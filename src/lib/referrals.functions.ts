import { createServerFn } from "@tanstack/react-start";

export const referralRecord = createServerFn({ method: "POST" })
  .inputValidator((data: { referee: string; code: string }) => data)
  .handler(async ({ data }) => {
    const { recordReferral } = await import("@/lib/referrals.server");
    return recordReferral(data.referee, data.code);
  });

export const referralStats = createServerFn({ method: "POST" })
  .inputValidator((data: { address: string }) => data)
  .handler(async ({ data }) => {
    const { getReferralStats } = await import("@/lib/referrals.server");
    return getReferralStats(data.address);
  });

export const referralClaim = createServerFn({ method: "POST" })
  .inputValidator((data: { address: string }) => data)
  .handler(async ({ data }) => {
    const { claimReferralRewards } = await import("@/lib/referrals.server");
    return claimReferralRewards(data.address);
  });
