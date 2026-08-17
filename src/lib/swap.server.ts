import { isAddress } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type RecordSwapInput = {
  wallet: string;
  chainId: number;
  tokenSymbol: string;
  amountIn: number;
  workOut: number;
  txHash: string;
};

export async function recordSwap(input: RecordSwapInput) {
  if (!isAddress(input.wallet)) throw new Error("Invalid wallet address");
  if (!/^0x[0-9a-fA-F]{64}$/.test(input.txHash)) throw new Error("Invalid transaction hash");
  if (!(input.amountIn > 0) || !(input.workOut > 0)) throw new Error("Invalid amount");

  const address = input.wallet.toLowerCase();

  const { data: existing } = await supabaseAdmin
    .from("work_swaps")
    .select("id")
    .eq("tx_hash", input.txHash)
    .maybeSingle();
  if (existing) throw new Error("This transaction was already credited");

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("address, work_balance")
    .eq("address", address)
    .maybeSingle();

  const nextBalance = Number(profile?.work_balance ?? 0) + input.workOut;

  if (profile) {
    await supabaseAdmin.from("profiles").update({ work_balance: nextBalance }).eq("address", address);
  } else {
    await supabaseAdmin.from("profiles").insert({ address, work_balance: nextBalance });
  }

  await supabaseAdmin.from("work_swaps").insert({
    wallet_address: address,
    chain_id: input.chainId,
    token_symbol: input.tokenSymbol,
    amount_in: input.amountIn,
    work_out: input.workOut,
    tx_hash: input.txHash,
  });

  return { balance: nextBalance };
}

export async function listSwaps(wallet: string) {
  const { data } = await supabaseAdmin
    .from("work_swaps")
    .select("*")
    .eq("wallet_address", wallet.toLowerCase())
    .order("created_at", { ascending: false })
    .limit(20);
  return data ?? [];
}
