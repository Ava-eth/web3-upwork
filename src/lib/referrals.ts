import { referralRecord, referralStats, referralClaim } from "@/lib/referrals.functions";

/**
 * Referral engine — client facade.
 *
 * All bookkeeping is server-side (see referrals.server.ts). A referral is only
 * rewarded once the referred wallet owns a `.work` name, proving its WorkChain identity.
 */

export interface ReferralConfig {
  rewardPerReferral: number; // in WORK
  refereeBonus: number; // in WORK
  minQualification: "mint_wns";
  isActive: boolean;
}

export interface ReferredUser {
  address: string;
  timestamp: number;
  qualified: boolean;
  qualificationStep: string;
  rewardEarned: number;
  claimed: boolean;
}

export interface ReferralStats {
  rewardPerReferral: number;
  totalInvited: number;
  qualifiedCount: number;
  totalEarnedWork: number;
  claimableWork: number;
  claimedWork: number;
  referees: ReferredUser[];
}

const DEFAULT_CONFIG: ReferralConfig = {
  rewardPerReferral: 50,
  refereeBonus: 0,
  minQualification: "mint_wns",
  isActive: true,
};

const CONFIG_KEY = "workchain.referral.config";
const PENDING_CODE_KEY = "workchain.ref.pending_code";

export function getReferralConfig(): ReferralConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw), minQualification: "mint_wns" };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function updateReferralConfig(updates: Partial<ReferralConfig>): ReferralConfig {
  const next = { ...getReferralConfig(), ...updates, minQualification: "mint_wns" as const };
  if (typeof window !== "undefined") localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
  return next;
}

/** Remember a `?ref=` code seen before the wallet connected, so it survives the connect step. */
export function stashReferralCode(code: string): void {
  if (typeof window === "undefined" || !code) return;
  if (!localStorage.getItem(PENDING_CODE_KEY)) localStorage.setItem(PENDING_CODE_KEY, code);
}

export function getStashedReferralCode(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(PENDING_CODE_KEY);
}

const EMPTY: ReferralStats = {
  rewardPerReferral: DEFAULT_CONFIG.rewardPerReferral,
  totalInvited: 0,
  qualifiedCount: 0,
  totalEarnedWork: 0,
  claimableWork: 0,
  claimedWork: 0,
  referees: [],
};

export async function recordReferral(refereeAddress: string, referrerCode: string): Promise<void> {
  if (!refereeAddress || !referrerCode) return;
  try {
    const res = await referralRecord({ data: { referee: refereeAddress, code: referrerCode } });
    if (res.recorded || res.reason === "Already referred" || res.reason === "Self-referral") {
      if (typeof window !== "undefined") localStorage.removeItem(PENDING_CODE_KEY);
    }
  } catch (e) {
    console.warn("Referral record failed:", e);
  }
}

export async function getReferralStats(address?: string): Promise<ReferralStats> {
  if (!address) return EMPTY;
  return referralStats({ data: { address } });
}

export async function claimReferralRewards(address: string): Promise<{ claimedAmount: number }> {
  if (!address) throw new Error("Wallet not connected");
  return referralClaim({ data: { address } });
}
