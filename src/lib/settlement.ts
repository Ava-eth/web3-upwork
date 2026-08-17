import { mainnet, base, polygon, arbitrum, optimism } from "wagmi/chains";

/** Price of 1 WORK in USD used for settlement quoting until the AMM is live. */
export const WORK_PRICE_USD = 0.1;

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
    id: base.id,
    name: "Base",
    short: "BASE",
    tokens: [
      { symbol: "USDC", address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    ],
  },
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
    id: polygon.id,
    name: "Polygon",
    short: "POL",
    tokens: [
      { symbol: "USDC", address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      { symbol: "USDT", address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    ],
  },
  {
    id: arbitrum.id,
    name: "Arbitrum",
    short: "ARB",
    tokens: [
      { symbol: "USDC", address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      { symbol: "USDT", address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    ],
  },
  {
    id: optimism.id,
    name: "Optimism",
    short: "OP",
    tokens: [
      { symbol: "USDC", address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      { symbol: "USDT", address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    ],
  },
];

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
