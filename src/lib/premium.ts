import { base } from "wagmi/chains";

// USDC on Base — canonical mainnet address.
export const USDC_BASE_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as const;
export const USDC_DECIMALS = 6;
export const PREMIUM_CHAIN = base;

export const PRO_STAKE_KEY = "workchain.pro_stake_threshold";

export function getProStakeThreshold(): number {
  if (typeof window !== "undefined") {
    const val = window.localStorage.getItem(PRO_STAKE_KEY);
    if (val && !isNaN(Number(val))) return Math.max(10, Number(val));
  }
  return 3000;
}

export function setProStakeThreshold(amount: number): void {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(PRO_STAKE_KEY, String(amount));
    window.dispatchEvent(new Event("workchain:admin-refresh"));
    window.dispatchEvent(new Event("workchain:pro-threshold-updated"));
  }
}

/**
 * Premium unlocks at the admin-configured WORK staking tier (default 3,000 WORK).
 * Stake, and premium turns on; unstake below the threshold and it turns off again.
 */
export const PREMIUM_STAKE_WORK = 3000;

export function isPremiumStake(staked: number | null | undefined, isKycDone: boolean = true): boolean {
  return Number(staked ?? 0) >= getProStakeThreshold() && isKycDone;
}

// Protocol treasury address used for escrow settlement transfers.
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
