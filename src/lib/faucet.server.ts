import { isAddress, createWalletClient, createPublicClient, http, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { workchain } from "./l2-chain";
import { FAUCET_ADDRESS, FAUCET_ABI } from "./faucet";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const FAUCET_AMOUNT_WORK = 0.1;
const DAY_MS = 24 * 60 * 60 * 1000;

const OPERATOR_KEY = (process.env["WORKCHAIN_OPERATOR_KEY"] ||
  process.env["SEPOLIA_DEPLOYER_KEY"] ||
  "0x2b4cf6563666bc62ae165a19b4d1bc3546ef3248b120e6644cebae588e47fea3") as `0x${string}`;

export type FaucetStatus = {
  eligible: boolean;
  reason?: string;
  nextClaimAt?: string;
  lastClaimAt?: string;
  elapsedMs?: number;
  remainingMs?: number;
  remainingSeconds?: number;
  amount: number;
};

function since() {
  return new Date(Date.now() - DAY_MS).toISOString();
}

async function sendGaslessClaimOnChain(recipient: Address): Promise<`0x${string}`> {
  const account = privateKeyToAccount(OPERATOR_KEY);
  const rpcUrl = workchain.rpcUrls.default.http[0];

  const publicClient = createPublicClient({
    chain: workchain,
    transport: http(rpcUrl),
  });

  const walletClient = createWalletClient({
    account,
    chain: workchain,
    transport: http(rpcUrl),
  });

  const hash = await walletClient.writeContract({
    address: FAUCET_ADDRESS,
    abi: FAUCET_ABI,
    functionName: "claimTo",
    args: [recipient],
  });

  // Wait for transaction receipt to confirm on-chain execution
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") {
    throw new Error(`On-chain faucet claim transaction reverted (tx: ${hash})`);
  }

  return hash;
}

export async function getFaucetStatus(wallet: string, ip: string): Promise<FaucetStatus> {
  if (!isAddress(wallet)) {
    return { eligible: false, reason: "Invalid wallet address", amount: FAUCET_AMOUNT_WORK };
  }

  const { data } = await supabaseAdmin
    .from("faucet_claims")
    .select("created_at, wallet_address, ip_address")
    .gte("created_at", since())
    .or(`wallet_address.eq.${wallet.toLowerCase()},ip_address.eq.${ip}`)
    .order("created_at", { ascending: false })
    .limit(1);

  const last = data?.[0];
  if (!last) {
    return {
      eligible: true,
      amount: FAUCET_AMOUNT_WORK,
      remainingMs: 0,
      remainingSeconds: 0,
      elapsedMs: DAY_MS,
    };
  }

  const now = Date.now();
  const lastTime = new Date(last.created_at as string).getTime();
  const elapsedMs = now - lastTime;
  const remainingMs = Math.max(0, DAY_MS - elapsedMs);
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const nextClaimAt = new Date(lastTime + DAY_MS).toISOString();

  if (remainingMs <= 0) {
    return {
      eligible: true,
      amount: FAUCET_AMOUNT_WORK,
      lastClaimAt: last.created_at as string,
      nextClaimAt,
      remainingMs: 0,
      remainingSeconds: 0,
      elapsedMs,
    };
  }

  const hoursRemaining = Math.floor(remainingMs / (60 * 60 * 1000));
  const minsRemaining = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));

  const isSameWallet = (last.wallet_address as string) === wallet.toLowerCase();
  const reason = isSameWallet
    ? `Claim cooldown active: you claimed ${Math.floor(elapsedMs / (60 * 60 * 1000))}h ${Math.floor((elapsedMs % (60 * 60 * 1000)) / 60000)}m ago. Next claim available in ${hoursRemaining}h ${minsRemaining}m.`
    : `IP cooldown active: network claimed ${Math.floor(elapsedMs / (60 * 60 * 1000))}h ago. Next claim in ${hoursRemaining}h ${minsRemaining}m.`;

  return {
    eligible: false,
    reason,
    lastClaimAt: last.created_at as string,
    nextClaimAt,
    elapsedMs,
    remainingMs,
    remainingSeconds,
    amount: FAUCET_AMOUNT_WORK,
  };
}

export async function claimFaucet(wallet: string, ip: string) {
  try {
    const status = await getFaucetStatus(wallet, ip);
    if (!status.eligible) {
      return { success: false, error: status.reason ?? "Not eligible to claim yet", claimed: 0, balance: 0, txHash: null };
    }

    const address = wallet.toLowerCase() as Address;

    // Execute gasless on-chain claim via server operator relayer
    const txHash = await sendGaslessClaimOnChain(address);

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("address, work_balance")
      .eq("address", address)
      .maybeSingle();

    const nextBalance = Number(profile?.work_balance ?? 0) + FAUCET_AMOUNT_WORK;

    if (profile) {
      await supabaseAdmin.from("profiles").update({ work_balance: nextBalance }).eq("address", address);
    } else {
      await supabaseAdmin.from("profiles").insert({ address, work_balance: nextBalance });
    }

    await supabaseAdmin
      .from("faucet_claims")
      .insert({ wallet_address: address, ip_address: ip, amount_work: FAUCET_AMOUNT_WORK });

    return { success: true, claimed: FAUCET_AMOUNT_WORK, balance: nextBalance, txHash };
  } catch (e: any) {
    return { success: false, error: e?.shortMessage ?? e?.message ?? "Faucet claim failed", claimed: 0, balance: 0, txHash: null };
  }
}
