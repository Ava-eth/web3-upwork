/**
 * WorkChain launch parameters.
 *
 * Values tagged `pdf` are fixed by the WorkChain master document and must not be
 * changed here without changing the document. Values tagged `open` are our own
 * decisions. See docs/CHAIN-PARAMETERS.md for the full annotated reference.
 */

export type ParamSource = "pdf" | "open";

export type ChainParam = {
  label: string;
  value: string;
  source: ParamSource;
  note?: string;
};

/** Consensus / execution parameters. None of these are specified by the doc. */
export const EXECUTION_PARAMS: ChainParam[] = [
  { label: "L2 block time", value: "2s", source: "open" },
  { label: "Gas limit", value: "30,000,000", source: "open" },
  { label: "EIP-1559 elasticity", value: "6", source: "open" },
  { label: "Base fee denominator", value: "250", source: "open" },
  { label: "Sequencer window", value: "3,600 L1 blocks (~12h)", source: "open" },
  { label: "Channel timeout", value: "300", source: "open" },
  { label: "Max sequencer drift", value: "600s", source: "open" },
  { label: "Data availability", value: "Blobs (EIP-4844), calldata fallback", source: "open" },
  { label: "Batch submission", value: "~5 min target", source: "open" },
  { label: "Proposal interval", value: "1,800 L2 blocks", source: "open" },
  { label: "Withdrawal challenge", value: "12h testnet · 7 days mainnet", source: "open" },
];

/** Architecture decisions fixed by the document. */
export const STACK_PARAMS: ChainParam[] = [
  { label: "Rollup type", value: "Optimistic — OP Stack", source: "pdf" },
  { label: "Settlement layer", value: "Ethereum L1", source: "pdf" },
  { label: "Native gas token", value: "WORK — no ETH abstraction, no paymaster", source: "pdf" },
  { label: "Sequencer at launch", value: "Centralized, operated by WorkChain", source: "pdf" },
  { label: "Sequencer roadmap", value: "Shared sequencer set or PoS rotation", source: "pdf" },
  { label: "Block explorer", value: "Blockscout", source: "pdf" },
  { label: "RPC topology", value: "Self-hosted node + Alchemy redundancy", source: "pdf" },
  { label: "Canonical bridge", value: "Moves WORK for gas only — user funds stay on their settlement chain", source: "pdf" },
];

/** Settlement chains carrying native escrow deployments. */
export const SETTLEMENT_CHAINS = ["Ethereum", "Base", "BNB Chain", "Avalanche", "Solana"] as const;

/* ------------------------------------------------------------------ */
/* WORK token                                                          */
/* ------------------------------------------------------------------ */

/** Final total supply: 100 billion WORK. */
export const TOTAL_SUPPLY = 100_000_000_000;

/** Planning price used for all illustrative figures. */
export const PLANNING_PRICE = 0.002;

/** Implied fully diluted valuation at the planning price. */
export const PLANNING_FDV = TOTAL_SUPPLY * PLANNING_PRICE;

/** Protocol-wide application bond bounds, in USD equivalent. */
export const BOND_USD_MIN = 0.01;
export const BOND_USD_MAX = 5.0;

/** Bond sink split: 0% burn, 30% to protocol treasury, 70% redistributed to stakers. */
export const BOND_BURN_SHARE = 0.0;
export const BOND_TREASURY_SHARE = 0.3;
export const BOND_STAKER_SHARE = 0.7;

export type Allocation = {
  line: string;
  range: string;
  percent: number;
  vesting: string;
};

export const ALLOCATIONS: Allocation[] = [
  { line: "Community — Staking rewards", range: "18–22%", percent: 20, vesting: "Emitted as staking yield" },
  { line: "Community — Chain Hub quests", range: "8–10%", percent: 9, vesting: "Emitted against the quest catalog" },
  { line: "Community — Ecosystem & grants", range: "8–10%", percent: 9, vesting: "Emitted over time" },
  { line: "Team", range: "15–20%", percent: 17, vesting: "4-year vest, 1-year cliff" },
  { line: "Investors", range: "15–20%", percent: 17, vesting: "4-year vest, 1-year cliff" },
  { line: "Treasury / Foundation", range: "10–15%", percent: 13, vesting: "Multi-year release" },
  { line: "Public sale / initial liquidity", range: "5–10%", percent: 8, vesting: "At or near TGE" },
  { line: "Reserve buffer", range: "—", percent: 7, vesting: "Unallocated" },
];

export function allocationTokens(percent: number): number {
  return (TOTAL_SUPPLY * percent) / 100;
}

/** Compact token formatting: 20,000,000,000 -> "20B". */
export function formatTokens(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toLocaleString(undefined, { maximumFractionDigits: 1 })}B`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 1 })}M`;
  return amount.toLocaleString();
}

export const STAKING_TIERS = [
  {
    stake: 1000,
    title: "Verified badge",
    benefits: ["KYC fast-track", "Verified badge on profile", "Higher trust signal in matching"],
  },
  {
    stake: 2000,
    title: "WORK Refund",
    benefits: [
      "Bond still applies in full at application",
      "Your share of the burned portion is credited back",
      "Not a waiver — the bond stays a real commitment signal",
    ],
  },
  {
    stake: 3000,
    title: "Premium mode",
    benefits: ["Premium mode for orgs and freelancers", "Advanced matching", "Reduced settlement fees"],
  },
] as const;
