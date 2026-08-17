import { createServerFn } from "@tanstack/react-start";

export const creditSwap = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      wallet: string;
      chainId: number;
      tokenSymbol: string;
      amountIn: number;
      workOut: number;
      txHash: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    const { recordSwap } = await import("@/lib/swap.server");
    return recordSwap(data);
  });

export const getSwapHistory = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string }) => data)
  .handler(async ({ data }) => {
    const { listSwaps } = await import("@/lib/swap.server");
    return listSwaps(data.wallet);
  });
