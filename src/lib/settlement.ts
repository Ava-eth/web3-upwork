import { mainnet, base, bsc, avalanche } from "wagmi/chains";
import { PLANNING_PRICE } from "@/lib/chain-parameters";

/** §7.3 planning price of 1 WORK in USD, used for quoting until the AMM is live. */
export const WORK_PRICE_USD = PLANNING_PRICE;

/** Protocol fee applied on swap-in, in basis points. */
export const SWAP_FEE_BPS = 50;

export type SettlementToken = {
  symbol: string;
  address: `0x${string}`;
  decimals: number;
};

export type SettlementChain = {
  id: number;
  name: string;
  short: string;
  tokens: SettlementToken[];
};

export const SETTLEMENT_CHAINS: SettlementChain[] = [
  {
    id: mainnet.id,
    name: "Ethereum",
    short: "ETH",
    tokens: [
      { symbol: "USDC", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      { symbol: "USDT", address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    ],
  },
  {
    id: base.id,
    name: "Base",
    short: "BASE",
    tokens: [
      { symbol: "USDC", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    ],
  },
  {
    id: bsc.id,
    name: "BNB Chain",
    short: "BNB",
    tokens: [
      { symbol: "USDC", address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d", decimals: 18 },
      { symbol: "USDT", address: "0x55d398326f99059fF775485246999027B3197955", decimals: 18 },
    ],
  },
  {
    id: avalanche.id,
    name: "Avalanche",
    short: "AVAX",
    tokens: [
      { symbol: "USDC", address: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", decimals: 6 },
      { symbol: "USDT", address: "0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7", decimals: 6 },
    ],
  },
];

/**
 * Solana is a settlement chain in the document but is non-EVM, so it is not
 * part of the wagmi/viem chain list. Deposits are routed separately.
 */
export const NON_EVM_SETTLEMENT = [{ name: "Solana", short: "SOL", tokens: ["USDC", "USDT"] }];

export const SETTLEMENT_TREASURY: `0x${string}` =
  (import.meta.env.VITE_SETTLEMENT_TREASURY as `0x${string}` | undefined) ??
  (import.meta.env.VITE_PREMIUM_TREASURY as `0x${string}` | undefined) ??
  "0x000000000000000000000000000000000000dEaD";

/** Amount of WORK received for a stablecoin amount, net of protocol fee. */
export function quoteWork(amountUsd: number): { fee: number; net: number; work: number } {
  const fee = (amountUsd * SWAP_FEE_BPS) / 10_000;
  const net = Math.max(amountUsd - fee, 0);
  return { fee, net, work: net / WORK_PRICE_USD };
}

export function formatUnitsFixed(units: bigint | undefined, decimals: number, dp = 2): string {
  if (units === undefined) return "0.00";
  return (Number(units) / 10 ** decimals).toFixed(dp);
}
