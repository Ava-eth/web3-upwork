/**
 * WorkChain L2 Faucet — On-chain native WORK token distribution
 * 
 * Contract deployed on WorkChain Testnet (chainId 1114)
 * Address: 0xc0ff4c28f4d29f556c1786b84a5f673254f96eea
 * RPC: https://rpc.workchain.website
 */

import { getAddress, type Address } from "viem";
import { l2Client, L2, assertContractDeployed, ContractUnavailableError } from "./l2-chain";


export const FAUCET_ADDRESS = getAddress("0xc0ff4c28f4d29f556c1786b84a5f673254f96eea") as Address;

export const FAUCET_ABI = [
  {
    type: "function",
    name: "claim",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
  {
    type: "function",
    name: "claimTo",
    stateMutability: "nonpayable",
    inputs: [{ name: "recipient", type: "address" }],
    outputs: [],
  },
  {
    type: "function",
    name: "nextClaimAt",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "lastClaimAt",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "timestamp", type: "uint256" }],
  },
  {
    type: "function",
    name: "dripAmount",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "cooldown",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "paused",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "event",
    name: "Claimed",
    inputs: [
      { name: "account", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
      { name: "nextClaimAt", type: "uint256", indexed: false },
    ],
  },
] as const;

export const FAUCET_CHAIN_ID = Number(
  ((typeof import.meta !== "undefined" && (import.meta as any).env) ? (import.meta as any).env.VITE_WORKCHAIN_CHAIN_ID : (typeof process !== "undefined" ? process.env.VITE_WORKCHAIN_CHAIN_ID : undefined)) ?? 1114
);

export type FaucetInfo = {
  dripAmount: bigint;
  cooldown: bigint;
  paused: boolean;
  lastClaimAt: bigint;
  nextClaimAt: bigint;
  eligible: boolean;
};

/**
 * Get faucet information for a specific address
 */
export async function getFaucetInfo(address: Address): Promise<FaucetInfo> {
  await assertContractDeployed(FAUCET_ADDRESS, "The WorkChain faucet");
  try {
    return await readFaucet(address);
  } catch (e: any) {
    throw new ContractUnavailableError(
      "rpc",
      `Faucet reads failed on ${L2.name}: ${e?.shortMessage ?? e?.message ?? "unknown error"}`,
    );
  }
}

async function readFaucet(address: Address): Promise<FaucetInfo> {
  const [dripAmount, cooldown, paused, lastClaimAt, nextClaimAt] = await Promise.all([
    l2Client.readContract({
      address: FAUCET_ADDRESS,
      abi: FAUCET_ABI,
      functionName: "dripAmount",
    }) as Promise<bigint>,
    l2Client.readContract({
      address: FAUCET_ADDRESS,
      abi: FAUCET_ABI,
      functionName: "cooldown",
    }) as Promise<bigint>,
    l2Client.readContract({
      address: FAUCET_ADDRESS,
      abi: FAUCET_ABI,
      functionName: "paused",
    }) as Promise<boolean>,
    l2Client.readContract({
      address: FAUCET_ADDRESS,
      abi: FAUCET_ABI,
      functionName: "lastClaimAt",
      args: [address],
    }) as Promise<bigint>,
    l2Client.readContract({
      address: FAUCET_ADDRESS,
      abi: FAUCET_ABI,
      functionName: "nextClaimAt",
      args: [address],
    }) as Promise<bigint>,
  ]);

  const now = BigInt(Math.floor(Date.now() / 1000));
  const eligible = !paused && (nextClaimAt === 0n || now >= nextClaimAt);

  return {
    dripAmount,
    cooldown,
    paused,
    lastClaimAt,
    nextClaimAt,
    eligible,
  };
}

export function formatDripAmount(wei: bigint): string {
  return (Number(wei) / 1e18).toFixed(2);
}

export function formatNextClaim(timestamp: bigint): string {
  if (timestamp === 0n) return "Eligible now";
  const date = new Date(Number(timestamp) * 1000);
  const now = Date.now();
  const diff = date.getTime() - now;

  if (diff <= 0) return "Eligible now";

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 24) {
    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

