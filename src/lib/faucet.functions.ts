import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

function callerIp() {
  const raw =
    getRequestHeader("cf-connecting-ip") ||
    getRequestHeader("x-forwarded-for") ||
    getRequestHeader("x-real-ip") ||
    "0.0.0.0";
  return raw.split(",")[0]!.trim();
}

export const faucetStatus = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string }) => data)
  .handler(async ({ data }) => {
    const { getFaucetStatus } = await import("@/lib/faucet.server");
    return getFaucetStatus(data.wallet, callerIp());
  });

export const faucetClaim = createServerFn({ method: "POST" })
  .inputValidator((data: { wallet: string }) => data)
  .handler(async ({ data }) => {
    const { claimFaucet } = await import("@/lib/faucet.server");
    return claimFaucet(data.wallet, callerIp());
  });
