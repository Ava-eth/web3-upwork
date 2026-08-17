import { isAddress } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const FAUCET_AMOUNT_WORK = 1;
const DAY_MS = 24 * 60 * 60 * 1000;

export type FaucetStatus = {
  eligible: boolean;
  reason?: string;
  nextClaimAt?: string;
  lastClaimAt?: string;
  amount: number;
};

function since() {
  return new Date(Date.now() - DAY_MS).toISOString();
}

export async function getFaucetStatus(wallet: string, ip: string): Promise<FaucetStatus> {
  if (!isAddress(wallet)) return { eligible: false, reason: "Invalid wallet address", amount: FAUCET_AMOUNT_WORK };

  const { data } = await supabaseAdmin
    .from("faucet_claims")
    .select("created_at, wallet_address, ip_address")
    .gte("created_at", since())
    .or(`wallet_address.eq.${wallet.toLowerCase()},ip_address.eq.${ip}`)
    .order("created_at", { ascending: false })
    .limit(1);

  const last = data?.[0];
  if (!last) return { eligible: true, amount: FAUCET_AMOUNT_WORK };

  const nextClaimAt = new Date(new Date(last.created_at as string).getTime() + DAY_MS).toISOString();
  return {
    eligible: false,
    reason:
      (last.wallet_address as string) === wallet.toLowerCase()
        ? "This wallet already claimed in the last 24 hours"
        : "This network address already claimed in the last 24 hours",
    lastClaimAt: last.created_at as string,
    nextClaimAt,
    amount: FAUCET_AMOUNT_WORK,
  };
}

export async function claimFaucet(wallet: string, ip: string) {
  const status = await getFaucetStatus(wallet, ip);
  if (!status.eligible) throw new Error(status.reason ?? "Not eligible");

  const address = wallet.toLowerCase();

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("wallet_address, work_balance")
    .eq("wallet_address", address)
    .maybeSingle();

  const nextBalance = Number(profile?.work_balance ?? 0) + FAUCET_AMOUNT_WORK;

  if (profile) {
    await supabaseAdmin.from("profiles").update({ work_balance: nextBalance }).eq("wallet_address", address);
  } else {
    await supabaseAdmin.from("profiles").insert({ wallet_address: address, work_balance: nextBalance });
  }

  await supabaseAdmin
    .from("faucet_claims")
    .insert({ wallet_address: address, ip_address: ip, amount_work: FAUCET_AMOUNT_WORK });

  return { claimed: FAUCET_AMOUNT_WORK, balance: nextBalance };
}
