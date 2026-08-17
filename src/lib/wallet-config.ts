import { SETTLEMENT_CHAINS, WORK_PRICE_USD } from "@/lib/settlement";

/** Gas charged in WORK for custodial actions (buy, withdraw request, apply). */
export const WALLET_GAS_WORK = 0.25;

export type DepositAsset = {
  chainId: number;
  chainName: string;
  symbol: string;
  decimals: number;
  address: `0x${string}`;
};

/** Only settlement layer assets may be deposited into the in-app wallet. */
export const DEPOSIT_ASSETS: DepositAsset[] = SETTLEMENT_CHAINS.flatMap((chain) =>
  chain.tokens.map((t) => ({
    chainId: chain.id,
    chainName: chain.name,
    symbol: t.symbol,
    decimals: t.decimals,
    address: t.address,
  })),
);

export function isSupportedDeposit(chainId: number, symbol: string) {
  return DEPOSIT_ASSETS.some((a) => a.chainId === chainId && a.symbol === symbol);
}

/** WORK received for a stable-asset amount, before gas. */
export function quoteWork(amountUsd: number) {
  return amountUsd / WORK_PRICE_USD;
}

export const WALLET_TX_LABELS: Record<string, string> = {
  deposit: "Deposit",
  buy_work: "Buy WORK",
  gas: "Gas",
  application: "Job application",
  refund: "Bond refund",
  withdrawal: "Withdrawal",
};
