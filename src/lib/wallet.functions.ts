import { createServerFn } from "@tanstack/react-start";

export const fetchWallet = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string }) => data)
  .handler(async ({ data }) => {
    const { getWallet } = await import("@/lib/wallet.server");
    return getWallet(data.wallet);
  });

export const depositToWallet = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { wallet: string; chainId: number; tokenSymbol: string; amount: number; txHash: string }) => data,
  )
  .handler(async ({ data }) => {
    const { recordDeposit } = await import("@/lib/wallet.server");
    return recordDeposit(data);
  });

export const buyWork = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string; chainId: number; tokenSymbol: string; amount: number }) => data)
  .handler(async ({ data }) => {
    const { buyWorkFromWallet } = await import("@/lib/wallet.server");
    return buyWorkFromWallet(data);
  });

export const importWallet = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string; imported: string; label?: string }) => data)
  .handler(async ({ data }) => {
    const { linkImportedWallet } = await import("@/lib/wallet.server");
    return linkImportedWallet(data);
  });

export const applyToJob = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string; jobId: string; message: string; bidUsdc: number }) => data)
  .handler(async ({ data }) => {
    const { applyToJobWithFee } = await import("@/lib/wallet.server");
    return applyToJobWithFee(data);
  });

export const applyCost = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string; jobId?: string }) => data)
  .handler(async ({ data }) => {
    const { getApplyCost } = await import("@/lib/wallet.server");
    return getApplyCost(data.wallet, data.jobId);
  });

export const chargeJobPostingFee = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string }) => data)
  .handler(async ({ data }) => {
    const { chargePostingFee } = await import("@/lib/wallet.server");
    return chargePostingFee(data.wallet);
  });

export const refundJobPostingFee = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string; amount: number }) => data)
  .handler(async ({ data }) => {
    const { refundPostingFee } = await import("@/lib/wallet.server");
    await refundPostingFee(data.wallet, data.amount);
    return { ok: true };
  });

export const postingCost = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string }) => data)
  .handler(async ({ data }) => {
    const { getPostingCost } = await import("@/lib/wallet.server");
    return getPostingCost(data.wallet);
  });
