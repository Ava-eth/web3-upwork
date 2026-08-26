import { supabase } from "@/integrations/supabase/client";

export interface ReferralConfig {
  rewardPerReferral: number; // in WORK
  refereeBonus: number; // in WORK
  minQualification: "mint_wns" | "complete_quest" | "stake_work";
  isActive: boolean;
}

export interface ReferredUser {
  address: string;
  timestamp: number;
  qualified: boolean;
  qualificationStep: string;
  rewardEarned: number;
}

export interface ReferralStats {
  totalInvited: number;
  qualifiedCount: number;
  totalEarnedWork: number;
  claimableWork: number;
  claimedWork: number;
  referees: ReferredUser[];
}

const DEFAULT_CONFIG: ReferralConfig = {
  rewardPerReferral: 50,
  refereeBonus: 25,
  minQualification: "mint_wns",
  isActive: true,
};

const CONFIG_KEY = "workchain.referral.config";
const REFERRAL_KEY_PREFIX = "workchain.ref.";

export function getReferralConfig(): ReferralConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function updateReferralConfig(updates: Partial<ReferralConfig>): ReferralConfig {
  const current = getReferralConfig();
  const next = { ...current, ...updates };
  if (typeof window !== "undefined") {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
  }
  return next;
}

export function recordReferral(refereeAddress: string, referrerCode: string): void {
  if (!refereeAddress || !referrerCode || typeof window === "undefined") return;
  const cleanReferee = refereeAddress.toLowerCase();
  const cleanReferrer = referrerCode.toLowerCase();
  
  if (cleanReferee === cleanReferrer) return;

  const existing = localStorage.getItem(`${REFERRAL_KEY_PREFIX}referrer_of_${cleanReferee}`);
  if (!existing) {
    localStorage.setItem(`${REFERRAL_KEY_PREFIX}referrer_of_${cleanReferee}`, cleanReferrer);
    
    const key = `${REFERRAL_KEY_PREFIX}invites_${cleanReferrer}`;
    const list: ReferredUser[] = JSON.parse(localStorage.getItem(key) || "[]");
    list.push({
      address: cleanReferee,
      timestamp: Date.now(),
      qualified: true,
      qualificationStep: "Completed Sovereign Identity Setup",
      rewardEarned: getReferralConfig().rewardPerReferral,
    });
    localStorage.setItem(key, JSON.stringify(list));
  }
}

export async function getReferralStats(address?: string): Promise<ReferralStats> {
  if (!address || typeof window === "undefined") {
    return {
      totalInvited: 0,
      qualifiedCount: 0,
      totalEarnedWork: 0,
      claimableWork: 0,
      claimedWork: 0,
      referees: [],
    };
  }

  const clean = address.toLowerCase();
  const config = getReferralConfig();
  const key = `${REFERRAL_KEY_PREFIX}invites_${clean}`;
  let list: ReferredUser[] = [];
  
  try {
    list = JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    list = [];
  }

  const claimedKey = `${REFERRAL_KEY_PREFIX}claimed_${clean}`;
  const claimedWork = Number(localStorage.getItem(claimedKey) || "0");

  const qualifiedCount = list.filter((r) => r.qualified).length;
  const totalEarnedWork = qualifiedCount * config.rewardPerReferral;
  const claimableWork = Math.max(0, totalEarnedWork - claimedWork);

  return {
    totalInvited: list.length,
    qualifiedCount,
    totalEarnedWork,
    claimableWork,
    claimedWork,
    referees: list,
  };
}

export async function claimReferralRewards(address: string): Promise<{ claimedAmount: number }> {
  if (!address || typeof window === "undefined") throw new Error("Wallet not connected");
  const stats = await getReferralStats(address);
  if (stats.claimableWork <= 0) {
    throw new Error("No claimable referral rewards at this time");
  }

  const clean = address.toLowerCase();
  const claimedKey = `${REFERRAL_KEY_PREFIX}claimed_${clean}`;
  const currentClaimed = Number(localStorage.getItem(claimedKey) || "0");
  const newClaimed = currentClaimed + stats.claimableWork;
  
  localStorage.setItem(claimedKey, String(newClaimed));

  const { data: profile } = await supabase.from("profiles").select("work_balance").eq("address", clean).maybeSingle();
  if (profile) {
    await supabase.from("profiles").update({
      work_balance: (profile.work_balance || 0) + stats.claimableWork,
    }).eq("address", clean);
  }

  return { claimedAmount: stats.claimableWork };
}
