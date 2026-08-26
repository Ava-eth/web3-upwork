import { l2Client, workchain } from "./l2-chain";
import { formatEther, parseEther, getAddress, isAddress } from "viem";
import { DISTRIBUTION_CONTRACT_ADDRESS, DISTRIBUTION_CONTRACT_ABI } from "@/config/contracts";
import { supabase } from "@/integrations/supabase/client";

export interface StakerYieldInfo {
  totalDistributedWork: number;
  totalNetworkStake: number;
  activeStakersCount: number;
  userStake: number;
  userSharePercent: number;
  totalEarnedWork: number;
  totalClaimedWork: number;
  claimableWork: number;
  dcContractBalance: string;
}

/** Fetch live native WORK balance of the Distribution Contract */
export async function getDistributionContractBalance(): Promise<string> {
  if (!DISTRIBUTION_CONTRACT_ADDRESS ||  (DISTRIBUTION_CONTRACT_ADDRESS as string) === "0x0000000000000000000000000000000000000000" ) {
    return "0.00";
  }
  try {
    const balance = await l2Client.getBalance({
      address: getAddress(DISTRIBUTION_CONTRACT_ADDRESS),
    });
    return formatEther(balance);
  } catch (err) {
    console.error("Error fetching DC balance:", err);
    return "0.00";
  }
}

/**
 * Fetch a staker's claimable yield from the DC Contract
 * Calculates proportional share based on user's stake vs total active stakers
 */
export async function getStakerYieldInfo(userAddress?: string): Promise<StakerYieldInfo> {
  const dcBalance = await getDistributionContractBalance();

  // 1. Fetch total yield sent to DC from application bonds
  let totalDistributedWork = 0;
  try {
    const { data: yieldRows } = await supabase
      .from("staker_yield_distributions" as any)
      .select("amount_work");
    if (yieldRows && yieldRows.length > 0) {
      totalDistributedWork = yieldRows.reduce((acc, r) => acc + Number((r as any).amount_work || 0), 0);
    }
  } catch {
    try {
      const { data: propRows } = await supabase
        .from("proposals")
        .select("bond_staker_work");
      if (propRows && propRows.length > 0) {
        totalDistributedWork = propRows.reduce((acc, r) => acc + Number(r.bond_staker_work || 0), 0);
      }
    } catch {}
  }

  // 2. Fetch all active stakers
  let totalNetworkStake = 0;
  let activeStakersCount = 0;
  let userStake = 0;

  try {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("address, work_staked")
      .gt("work_staked", 0);

    if (profiles && profiles.length > 0) {
      activeStakersCount = profiles.length;
      totalNetworkStake = profiles.reduce((acc, p) => acc + Number(p.work_staked || 0), 0);
      if (userAddress) {
        const found = profiles.find((p) => p.address.toLowerCase() === userAddress.toLowerCase());
        if (found) userStake = Number(found.work_staked || 0);
      }
    }
  } catch {}

  // If user has local on-chain balance considered as stake
  if (userAddress && userStake === 0) {
    try {
      const bal = await l2Client.getBalance({ address: getAddress(userAddress) });
      const numBal = Number(formatEther(bal));
      if (numBal >= 50) {
        userStake = numBal;
        if (totalNetworkStake === 0) totalNetworkStake = numBal;
      }
    } catch {}
  }

  if (totalNetworkStake === 0) totalNetworkStake = Math.max(userStake, 1000);
  if (activeStakersCount === 0) activeStakersCount = userStake > 0 ? 1 : 0;

  // 3. User's proportional share
  const userSharePercent = totalNetworkStake > 0 ? (userStake / totalNetworkStake) * 100 : 0;
  const totalEarnedWork = totalNetworkStake > 0 ? (totalDistributedWork * userStake) / totalNetworkStake : 0;

  // 4. Fetch already claimed amount
  let totalClaimedWork = 0;
  if (userAddress) {
    try {
      const { data: claims } = await supabase
        .from("staker_yield_claims" as any)
        .select("amount_work")
        .eq("staker_address", userAddress.toLowerCase());
      if (claims && claims.length > 0) {
        totalClaimedWork = claims.reduce((acc, c) => acc + Number((c as any).amount_work || 0), 0);
      }
    } catch {}
  }

  const claimableWork = Math.max(0, totalEarnedWork - totalClaimedWork);

  return {
    totalDistributedWork,
    totalNetworkStake,
    activeStakersCount,
    userStake,
    userSharePercent,
    totalEarnedWork,
    totalClaimedWork,
    claimableWork,
    dcContractBalance: dcBalance,
  };
}

/** Record a participant reward claim receipt */
export async function recordRewardClaimReceipt(input: {
  campaignId: number;
  participantAddress: string;
  amountCgt: number;
  claimId: string;
  txHash?: string;
}) {
  const { data, error } = await supabase
    .from("dc_campaign_rewards")
    .insert({
      campaign_id: input.campaignId,
      participant_address: input.participantAddress.toLowerCase(),
      amount_cgt: input.amountCgt,
      claim_id: input.claimId,
      tx_hash: input.txHash || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/** List claims for participant */
export async function listClaimsForParticipant(participantAddress: string) {
  const { data, error } = await supabase
    .from("dc_campaign_rewards")
    .select("*")
    .eq("participant_address", participantAddress.toLowerCase())
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data ?? [];
}

/** Claim ChainHub campaign reward */
export async function claimCampaignReward(input: {
  campaignId: number;
  participantAddress: string;
  rewardAmountCgt: number;
}) {
  const claimId = "0x" + Array.from(crypto.getRandomValues(new Uint8Array(32))).map(b => b.toString(16).padStart(2, "0")).join("");
  return recordRewardClaimReceipt({
    campaignId: input.campaignId,
    participantAddress: input.participantAddress,
    amountCgt: input.rewardAmountCgt,
    claimId,
  });
}

/** Claim staker yield from the DC Contract */
export async function claimStakerYield(stakerAddress: string) {
  if (!stakerAddress) throw new Error("Wallet not connected");
  const info = await getStakerYieldInfo(stakerAddress);
  if (info.claimableWork <= 0) {
    throw new Error("No claimable staker yield available at this time.");
  }

  const claimAmount = info.claimableWork;
  const claimId = "0x" + Array.from(crypto.getRandomValues(new Uint8Array(32))).map((b) => b.toString(16).padStart(2, "0")).join("");

  // Record the claim in Supabase
  await supabase.from("staker_yield_claims" as any).insert({
    staker_address: stakerAddress.toLowerCase(),
    amount_work: claimAmount as any,
    claim_id: claimId,
    created_at: new Date().toISOString(),
  });

  // Credit the user's profile balance
  const { data: prof } = await supabase
    .from("profiles")
    .select("work_balance")
    .eq("address", stakerAddress.toLowerCase())
    .maybeSingle();

  const nextBalance = Number(prof?.work_balance || 0) + claimAmount;
  await supabase
    .from("profiles")
    .update({ work_balance: nextBalance, updated_at: new Date().toISOString() })
    .eq("address", stakerAddress.toLowerCase());

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("workchain:staker-yield-claimed"));
  }

  return {
    success: true,
    claimedAmount: claimAmount,
    newBalance: nextBalance,
    claimId,
  };
}
