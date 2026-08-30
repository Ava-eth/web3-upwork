import { l2Client } from "@/lib/l2-chain";
import { formatEther, getAddress, isAddress } from "viem";
import { supabase } from "@/integrations/supabase/client";
import { isPremiumStake } from "@/lib/premium";

export const UNBONDING_DAYS = 7;
export const MIN_STAKE = 100;

export type StakeAction = "stake" | "unstake_request" | "claim";
export type StakeStatus = "completed" | "pending" | "cancelled";

export type StakeEvent = {
  id: string;
  address: string;
  action: StakeAction;
  amount: number;
  unlock_at: string | null;
  status: StakeStatus;
  note: string | null;
  created_at: string;
};

export type StakePosition = {
  balance: number;
  staked: number;
  unstaking: number;
  claimable: number;
  unbondingPositions: { id: string; amount: number; unlocksAt: number }[];
  pending: StakeEvent[];
  events: StakeEvent[];
};

export type StakingTier = {
  key: string;
  name: string;
  threshold: number;
  benefits: string[];
};

export const STAKING_TIERS: StakingTier[] = [
  { key: "verified", name: "Verified badge", threshold: 1000, benefits: ["KYC fast-track", "Verified check on profile", "Higher trust signal"] },
  { key: "refund", name: "WORK refund", threshold: 2000, benefits: ["Application bond refunds", "Reduced pay-to-play cost", "Staker redistribution credit"] },
  { key: "premium", name: "Premium mode", threshold: 3000, benefits: ["Premium org + freelancer features", "Priority placement", "Reduced settlement fees"] },
  { key: "ghost", name: "Anonymous Ghost", threshold: 200000, benefits: ["100% Zero-KYC privacy mode", "Automated 7% escrow protocol", "Collateralized dispute protection", "Anti-scam staking protection"] },
];

export function tierForStake(stakedOrTotal: number) {
  // All WORK tokens (MetaMask held + In-App Wallet held + Staked) count towards tier perks
  const unlocked = STAKING_TIERS.filter((t) => stakedOrTotal >= t.threshold);
  const current = unlocked[unlocked.length - 1] ?? null;
  const next = STAKING_TIERS.find((t) => stakedOrTotal < t.threshold) ?? null;
  return { current, next, unlocked };
}

function normalize(raw: any): StakeEvent {
  return {
    id: raw.id,
    address: raw.address,
    action: raw.action as StakeAction,
    amount: Number(raw.amount ?? 0),
    unlock_at: raw.unlock_at ?? null,
    status: raw.status as StakeStatus,
    note: raw.note ?? null,
    created_at: raw.created_at,
  };
}

async function readProfileBalances(address: string) {
  if (!address) return { balance: 0, staked: 0, unstaking: 0 };

  // 1. Fetch live native WORK token balance from connected address
  let onChainWork = 0;
  try {
    const formattedAddr = isAddress(address) ? getAddress(address) : address;
    const balanceWei = await l2Client.getBalance({ address: formattedAddr as any });
    onChainWork = Number(formatEther(balanceWei));
  } catch (err) {
    console.warn("Failed to fetch live on-chain balance from WorkChain L2:", err);
  }

  // 2. Fetch in-app local wallet balance if present
  let inAppWork = 0;
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem("workchain_local_inapp_wallet_pk_v1");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.address && parsed.address.toLowerCase() !== address.toLowerCase()) {
          const inAppWei = await l2Client.getBalance({ address: parsed.address as any });
          inAppWork = Number(formatEther(inAppWei));
        }
      }
    } catch {}
  }

  // 3. Fetch recorded staking records from database
  let dbStaked = 0;
  let dbUnstaking = 0;
  try {
    const { data } = await supabase
      .from("profiles")
      .select("work_balance, work_staked, work_unstaking")
      .eq("address", address.toLowerCase())
      .maybeSingle();
    
    dbStaked = Number(data?.work_staked ?? 0);
    dbUnstaking = Number((data as any)?.work_unstaking ?? 0);
  } catch (err) {
    console.warn("Failed to fetch staking profile from DB:", err);
  }

  const totalLiquid = onChainWork + inAppWork;

  return {
    balance: totalLiquid,
    staked: dbStaked,
    unstaking: dbUnstaking,
  };
}

async function writeProfileBalances(
  address: string,
  values: { work_balance: number; work_staked: number; work_unstaking: number },
) {
  const { error } = await supabase
    .from("profiles")
    // Premium is derived from stake, so it is re-evaluated on every balance write.
    .update({ ...values, is_premium: isPremiumStake(values.work_staked) })
    .eq("address", address.toLowerCase());
  if (error) throw error;
}

export async function getStakePosition(address: string): Promise<StakePosition> {
  const balances = await readProfileBalances(address);
  const { data, error } = await supabase
    .from("work_stake_events")
    .select("*")
    .eq("address", address.toLowerCase())
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;

  const events = (data ?? []).map(normalize);
  const pending = events.filter((e) => e.action === "unstake_request" && e.status === "pending");
  const now = Date.now();
  const claimable = pending
    .filter((e) => e.unlock_at && new Date(e.unlock_at).getTime() <= now)
    .reduce((sum, e) => sum + e.amount, 0);

  const unbondingPositions = pending.map((e) => ({
    id: e.id,
    amount: e.amount,
    unlocksAt: e.unlock_at ? new Date(e.unlock_at).getTime() : now,
  }));

  return { ...balances, claimable, unbondingPositions, pending, events };
}

export async function stakeWork(address: string, amount: number): Promise<void> {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a valid amount.");
  if (amount < MIN_STAKE) throw new Error(`Minimum stake is ${MIN_STAKE} WORK.`);
  const b = await readProfileBalances(address);
  if (amount > b.balance) throw new Error("Not enough liquid WORK in your account.");

  await writeProfileBalances(address, {
    work_balance: b.balance - amount,
    work_staked: b.staked + amount,
    work_unstaking: b.unstaking,
  });

  const { error } = await supabase.from("work_stake_events").insert({
    address: address.toLowerCase(),
    action: "stake",
    amount,
    status: "completed",
  });
  if (error) throw error;
}

export async function requestUnstake(address: string, amount: number): Promise<void> {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Enter a valid amount.");
  const b = await readProfileBalances(address);
  if (amount > b.staked) throw new Error("Amount exceeds your staked balance.");

  const unlockAt = new Date(Date.now() + UNBONDING_DAYS * 24 * 60 * 60 * 1000).toISOString();

  await writeProfileBalances(address, {
    work_balance: b.balance,
    work_staked: b.staked - amount,
    work_unstaking: b.unstaking + amount,
  });

  const { error } = await supabase.from("work_stake_events").insert({
    address: address.toLowerCase(),
    action: "unstake_request",
    amount,
    status: "pending",
    unlock_at: unlockAt,
  });
  if (error) throw error;
}

export async function cancelUnstake(eventId: string, address: string): Promise<void> {
  const { data, error } = await supabase
    .from("work_stake_events")
    .select("*")
    .eq("id", eventId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.status !== "pending") throw new Error("This request is no longer pending.");

  const amount = Number(data.amount ?? 0);
  const b = await readProfileBalances(address);

  await writeProfileBalances(address, {
    work_balance: b.balance,
    work_staked: b.staked + amount,
    work_unstaking: Math.max(0, b.unstaking - amount),
  });

  const { error: updateError } = await supabase
    .from("work_stake_events")
    .update({ status: "cancelled" })
    .eq("id", eventId);
  if (updateError) throw updateError;
}

export async function claimUnstaked(address: string): Promise<number> {
  const position = await getStakePosition(address);
  const now = Date.now();
  const ready = position.pending.filter((e) => e.unlock_at && new Date(e.unlock_at).getTime() <= now);
  if (ready.length === 0) throw new Error("Nothing is ready to claim yet.");

  const total = ready.reduce((sum, e) => sum + e.amount, 0);

  await writeProfileBalances(address, {
    work_balance: position.balance + total,
    work_staked: position.staked,
    work_unstaking: Math.max(0, position.unstaking - total),
  });

  const { error } = await supabase
    .from("work_stake_events")
    .update({ status: "completed" })
    .in("id", ready.map((e) => e.id));
  if (error) throw error;

  const { error: claimError } = await supabase.from("work_stake_events").insert({
    address: address.toLowerCase(),
    action: "claim",
    amount: total,
    status: "completed",
  });
  if (claimError) throw claimError;

  return total;
}

export function formatWork(value: number): string {
  return `${Number(value ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} WORK`;
}

export function timeUntil(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Ready";
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  if (days > 0) return `${days}d ${hours}h left`;
  const minutes = Math.floor((ms % 3600000) / 60000);
  return `${hours}h ${minutes}m left`;
}
