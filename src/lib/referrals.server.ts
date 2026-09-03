import { isAddress, keccak256, toBytes, type Address } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { l2Client } from "./l2-chain";

/**
 * Referral engine (server-only).
 *
 * A referral only pays out once the referee proves their WorkChain identity by
 * owning a `.work` name. Qualification is checked against the WNS directory and
 * confirmed on-chain against the WNS registry whenever the RPC is reachable.
 */

export const REFERRAL_REWARD_WORK = Number(process.env["REFERRAL_REWARD_WORK"] ?? 50);

const WNS_ADDRESS = (process.env["VITE_WNS_ADDRESS"] ?? "0x7fb890779965f0131c31691060010a92492ec918") as Address;
const ZERO = "0x0000000000000000000000000000000000000000";
const RECORD_OF_ABI = [
  {
    type: "function",
    name: "recordOf",
    stateMutability: "view",
    inputs: [{ name: "nameHash", type: "bytes32" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "owner", type: "address" },
          { name: "resolver", type: "address" },
          { name: "expiresAt", type: "uint64" },
        ],
      },
    ],
  },
] as const;

export type ReferralRow = {
  id: string;
  referee_address: string;
  referrer_address: string;
  referrer_code: string;
  qualified_at: string | null;
  qualified_label: string | null;
  reward_work: number;
  claimed_at: string | null;
  created_at: string;
};

const db = () => supabaseAdmin as any;

function normalizeLabel(input: string) {
  return input.trim().toLowerCase().replace(/\.work$/, "");
}

/** Resolve a referral code (wallet address or `.work` name) to a wallet address. */
export async function resolveReferrerCode(code: string): Promise<string | null> {
  const raw = code.trim();
  if (!raw) return null;
  if (isAddress(raw)) return raw.toLowerCase();

  const label = normalizeLabel(raw);
  if (!/^[a-z0-9-]{3,63}$/.test(label)) return null;

  const { data: wns } = await db().from("wns_names").select("owner_address").eq("label", label).maybeSingle();
  if (wns?.owner_address) return String(wns.owner_address).toLowerCase();

  const { data: prof } = await db().from("profiles").select("address").eq("wns_domain", `${label}.work`).maybeSingle();
  if (prof?.address) return String(prof.address).toLowerCase();

  return null;
}

/** Labels the directory believes this wallet owns. */
async function directoryLabelsFor(address: string): Promise<string[]> {
  const labels = new Set<string>();
  const { data: rows } = await db().from("wns_names").select("label").eq("owner_address", address);
  for (const r of rows ?? []) labels.add(normalizeLabel(String(r.label)));
  const { data: prof } = await db().from("profiles").select("wns_domain").eq("address", address).maybeSingle();
  if (prof?.wns_domain) labels.add(normalizeLabel(String(prof.wns_domain)));
  return Array.from(labels).filter(Boolean);
}

/**
 * Returns the `.work` label proving this wallet's identity, or null.
 * On-chain ownership is authoritative: checks on blockchain and purges stale records from DB.
 */
export async function findProvenWorkName(address: string): Promise<string | null> {
  const addr = address.toLowerCase();
  const labels = await directoryLabelsFor(addr);
  if (labels.length === 0) return null;

  for (const label of labels) {
    try {
      const rec: any = await l2Client.readContract({
        address: WNS_ADDRESS,
        abi: RECORD_OF_ABI,
        functionName: "recordOf",
        args: [keccak256(toBytes(label))],
      });
      const owner = String(Array.isArray(rec) ? rec[0] : rec?.owner ?? ZERO).toLowerCase();
      const expiresAt = Number(Array.isArray(rec) ? rec[2] : rec?.expiresAt ?? 0n);
      if (owner === addr && expiresAt * 1000 > Date.now()) return label;
      if (owner !== ZERO && (owner !== addr || expiresAt * 1000 <= Date.now())) {
        // Directory is stale for this label — clean database!
        await db().from("wns_names").delete().eq("label", label).eq("owner_address", addr);
        await db().from("profiles").update({ wns_domain: null }).eq("address", addr).eq("wns_domain", `${label}.work`);
        continue;
      }
    } catch {
      // RPC unreachable or contract missing — trust directory record as fallback.
      return label;
    }
  }
  return null;
}

export async function recordReferral(refereeAddress: string, referrerCode: string) {
  if (!isAddress(refereeAddress)) return { recorded: false, reason: "Invalid wallet" };
  const referee = refereeAddress.toLowerCase();
  const referrer = await resolveReferrerCode(referrerCode);
  if (!referrer) return { recorded: false, reason: "Unknown referral code" };
  if (referrer === referee) return { recorded: false, reason: "Self-referral" };

  const { data: existing } = await db().from("referrals").select("id").eq("referee_address", referee).maybeSingle();
  if (existing) return { recorded: false, reason: "Already referred" };

  // Wallets that already hold a .work identity are not new users — no reward.
  if (await findProvenWorkName(referee)) return { recorded: false, reason: "Wallet already has a .work identity" };

  const { error } = await db().from("referrals").insert({
    referee_address: referee,
    referrer_address: referrer,
    referrer_code: referrerCode.trim().toLowerCase(),
    reward_work: REFERRAL_REWARD_WORK,
  });
  if (error) return { recorded: false, reason: error.message };
  return { recorded: true };
}

/** Re-check unqualified referees for a referrer and mark those who now own a .work name. */
async function refreshQualifications(referrer: string) {
  const { data: pending } = await db()
    .from("referrals")
    .select("id, referee_address")
    .eq("referrer_address", referrer)
    .is("qualified_at", null);
  for (const row of pending ?? []) {
    const label = await findProvenWorkName(String(row.referee_address));
    if (label) {
      await db()
        .from("referrals")
        .update({ qualified_at: new Date().toISOString(), qualified_label: `${label}.work` })
        .eq("id", row.id);
    }
  }
}

export async function getReferralStats(address: string) {
  const referrer = address.toLowerCase();
  await refreshQualifications(referrer);

  const { data } = await db()
    .from("referrals")
    .select("*")
    .eq("referrer_address", referrer)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as ReferralRow[];

  const qualified = rows.filter((r) => r.qualified_at);
  const totalEarnedWork = qualified.reduce((s, r) => s + Number(r.reward_work), 0);
  const claimedWork = qualified.filter((r) => r.claimed_at).reduce((s, r) => s + Number(r.reward_work), 0);

  return {
    rewardPerReferral: REFERRAL_REWARD_WORK,
    totalInvited: rows.length,
    qualifiedCount: qualified.length,
    totalEarnedWork,
    claimedWork,
    claimableWork: totalEarnedWork - claimedWork,
    referees: rows.map((r) => ({
      address: r.referee_address,
      timestamp: new Date(r.created_at).getTime(),
      qualified: !!r.qualified_at,
      qualificationStep: r.qualified_at
        ? `Registered ${r.qualified_label} — identity proven`
        : "Pending: needs a .work name",
      rewardEarned: r.qualified_at ? Number(r.reward_work) : 0,
      claimed: !!r.claimed_at,
    })),
  };
}

export async function claimReferralRewards(address: string) {
  const referrer = address.toLowerCase();
  await refreshQualifications(referrer);

  const { data } = await db()
    .from("referrals")
    .select("id, reward_work")
    .eq("referrer_address", referrer)
    .not("qualified_at", "is", null)
    .is("claimed_at", null);
  const rows = (data ?? []) as Pick<ReferralRow, "id" | "reward_work">[];
  const amount = rows.reduce((s, r) => s + Number(r.reward_work), 0);
  if (amount <= 0) throw new Error("No claimable referral rewards — rewards unlock once a referee registers a .work name.");

  const now = new Date().toISOString();
  const ids = rows.map((r) => r.id);
  const { data: marked, error } = await db()
    .from("referrals")
    .update({ claimed_at: now })
    .in("id", ids)
    .is("claimed_at", null)
    .select("reward_work");
  if (error) throw new Error(error.message);
  const credited = ((marked ?? []) as { reward_work: number }[]).reduce((s, r) => s + Number(r.reward_work), 0);
  if (credited <= 0) throw new Error("Rewards were already claimed.");

  const { data: profile } = await db().from("profiles").select("work_balance").eq("address", referrer).maybeSingle();
  if (profile) {
    await db().from("profiles").update({ work_balance: Number(profile.work_balance ?? 0) + credited }).eq("address", referrer);
  } else {
    await db().from("profiles").insert({ address: referrer, work_balance: credited });
  }
  return { claimedAmount: credited };
}
