import { l2Client } from "./l2-chain";
import { parseEther, formatEther, getAddress, stringToHex, pad } from "viem";
import { QUEST_BADGE_FACTORY_ADDRESS, QUEST_BADGE_FACTORY_ABI } from "@/config/contracts";
import { supabase } from "@/integrations/supabase/client";

export function stringToBytes32(str: string): `0x${string}` {
  const hex = stringToHex(str.slice(0, 32));
  return pad(hex, { size: 32, dir: "right" });
}

export function resolveBadgeImageUri(input?: string): string {
  if (!input || !input.trim()) return "https://app.workchain.website/workchain-logo.png";
  const trimmed = input.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("ipfs://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }
  return `ipfs://${trimmed}`;
}

/** Generate standard ERC-721 On-Chain Metadata URI for Quest NFT Badge */
export function generateQuestBadgeMetadata(questTitle: string, badgeName: string, imageInput?: string) {
  const imageUrl = resolveBadgeImageUri(imageInput);

  const jsonMetadata = {
    name: badgeName || `${questTitle} Pioneer Badge`,
    description: `Official WorkChain L2 Quest NFT Badge awarded for successfully completing the ${questTitle} campaign.`,
    image: imageUrl,
    external_url: "https://workchain.website/chainhub",
    attributes: [
      { trait_type: "Platform", value: "WorkChain L2" },
      { trait_type: "Chain ID", value: 1114 },
      { trait_type: "Quest", value: questTitle },
      { trait_type: "Reward Type", value: "NFT Badge + WORK Token" },
      { trait_type: "Gas Token", value: "Native WORK" },
      { trait_type: "Standard", value: "ERC-721" },
    ],
  };

  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(jsonMetadata))));
  return `data:application/json;base64,${encoded}`;
}

/** Check if Quest NFT Collection is deployed on-chain */
export async function getQuestBadgeCollectionAddress(questId: string): Promise<string | null> {
  if (!QUEST_BADGE_FACTORY_ADDRESS || (QUEST_BADGE_FACTORY_ADDRESS as string) === "0x0000000000000000000000000000000000000000") {
    return null;
  }
  try {
    const bytesId = stringToBytes32(questId);
    const addr = await l2Client.readContract({
      address: getAddress(QUEST_BADGE_FACTORY_ADDRESS),
      abi: QUEST_BADGE_FACTORY_ABI,
      functionName: "getBadgeCollection",
      args: [bytesId],
    });
    if (addr && addr !== "0x0000000000000000000000000000000000000000") {
      return addr as string;
    }
    return null;
  } catch (err) {
    console.error("Error fetching badge collection address:", err);
    return null;
  }
}
