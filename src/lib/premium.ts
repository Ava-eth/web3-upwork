import { base } from "wagmi/chains";

// USDC on Base — canonical mainnet address.
export const USDC_BASE_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const;
export const USDC_DECIMALS = 6;
export const PREMIUM_CHAIN = base;

// Deposit threshold for premium account (in USDC).
export const PREMIUM_THRESHOLD_USDC = 1000;

// Treasury address that receives the premium deposit.
// Configure via VITE_PREMIUM_TREASURY; falls back to a burn address until set.
export const PREMIUM_TREASURY: `0x${string}` =
  (import.meta.env.VITE_PREMIUM_TREASURY as `0x${string}` | undefined) ??
  "0x000000000000000000000000000000000000dEaD";

export const ERC20_TRANSFER_ABI = [
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export function usdcToUnits(amount: number): bigint {
  return BigInt(Math.round(amount * 10 ** USDC_DECIMALS));
}

export function unitsToUsdc(units: bigint | undefined | null): number {
  if (!units) return 0;
  return Number(units) / 10 ** USDC_DECIMALS;
}
