import { l2Client } from "./l2-chain";
import { parseEther, formatEther, getAddress } from "viem";
import { DISTRIBUTION_CONTRACT_ADDRESS, DISTRIBUTION_CONTRACT_ABI } from "@/config/contracts";
import { supabase } from "@/integrations/supabase/client";

/** Fetch live native CGT balance of the Distribution Contract */
export async function getDistributionContractBalance(): Promise<string> {
  if (!DISTRIBUTION_CONTRACT_ADDRESS || DISTRIBUTION_CONTRACT_ADDRESS === "0x0000000000000000000000000000000000000000") {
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

/** Record a participant CGT reward claim receipt in database */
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

/** Fetch user claim receipts for a campaign */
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
