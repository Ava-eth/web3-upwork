import { verifyMessage, isAddress, getAddress, keccak256, toHex } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const norm = (a: string) => a.trim().toLowerCase();

import { WORK_PRICE_USD } from "@/lib/settlement";

export const KYC_VERIFICATION_FEE_USD = 1.0; // Strictly $1.00 USD

/** Calculates the exact WORK amount for $1.00 USD at any current WORK price */
export function getKycFeeInWork(customPriceUsd?: number): number {
  const price = customPriceUsd && customPriceUsd > 0 ? customPriceUsd : WORK_PRICE_USD;
  return Math.max(1, Math.ceil(KYC_VERIFICATION_FEE_USD / (price > 0 ? price : 0.002)));
}

export const KYC_FEE_WORK = getKycFeeInWork();

export type WalletAuth = {
  address: string;
  message: string;
  signature: `0x${string}`;
};

export type KycSubmission = {
  id: string;
  address: string;
  full_name: string;
  country: string;
  id_type: string;
  document_front_url?: string;
  document_back_url?: string;
  selfie_url?: string;
  contact_handle?: string;
  fee_work: number;
  status: "pending_review" | "active" | "rejected" | "revoked";
  rejection_reason?: string | null;
  attestation_hash?: string;
  verified_at?: string | null;
  created_at: string;
};

/** Verifies an EIP-191 personal_sign proving control of the wallet. */
export async function verifyWalletAuth(auth: WalletAuth): Promise<string> {
  if (!isAddress(auth.address)) throw new Error("Invalid address");
  const tsMatch = auth.message.match(/ts=(\d+)/);
  if (!tsMatch) throw new Error("Malformed verification message");
  const ts = Number(tsMatch[1]);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 10 * 60 * 1000) {
    throw new Error("Verification message expired — please sign again");
  }
  const valid = await verifyMessage({
    address: getAddress(auth.address),
    message: auth.message,
    signature: auth.signature,
  });
  if (!valid) throw new Error("Invalid signature");
  return norm(auth.address);
}

export async function getAttestation(address: string): Promise<any | null> {
  const normalized = norm(address);
  const { data, error } = await supabaseAdmin
    .from("kyc_attestations")
    .select("*")
    .eq("address", normalized)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn("Error fetching KYC attestation:", error.message);
    return null;
  }
  return data ?? null;
}

/**
 * Submits a human KYC application and deducts the $1.00 USD (500 WORK) processing fee.
 */
export async function submitHumanKyc(input: {
  auth: WalletAuth;
  fullName: string;
  country: string;
  idType: string;
  documentFrontUrl: string;
  documentBackUrl?: string;
  selfieUrl: string;
  contactHandle?: string;
  txHash?: string;
}): Promise<{ success: boolean; id: string; status: string }> {
  const address = await verifyWalletAuth(input.auth);

  if (!input.fullName.trim()) throw new Error("Full Legal Name is required.");
  if (!input.country.trim()) throw new Error("Country of Residence is required.");
  if (!input.documentFrontUrl.trim()) throw new Error("ID Document Photo is required.");
  if (!input.selfieUrl.trim()) throw new Error("Live Selfie proof is required.");

  // 0. Block duplicate applications — never charge twice for an open or approved case
  const existing = await getAttestation(address);
  if (existing?.status === "active") {
    throw new Error("This wallet is already verified.");
  }
  if (existing?.status === "pending_review") {
    throw new Error("You already have an application under review. You will be notified once a reviewer completes it.");
  }

  // 1. Verify and deduct 500 WORK fee ($1.00 USD)
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("work_balance")
    .eq("address", address)
    .maybeSingle();

  const dynamicKycFee = getKycFeeInWork();
  const currentBal = Number(profile?.work_balance ?? 0);

  // If paid on-chain via txHash, we do not double-deduct from DB balance
  if (!input.txHash && currentBal < dynamicKycFee) {
    throw new Error(
      `Insufficient WORK balance for KYC verification. Required: ${dynamicKycFee} WORK ($1.00 USD). You have ${currentBal.toFixed(2)} WORK.`
    );
  }

  if (!input.txHash) {
    await supabaseAdmin
      .from("profiles")
      .update({ work_balance: Math.max(0, currentBal - dynamicKycFee) })
      .eq("address", address);
  }

  try {
    await supabaseAdmin.from("custodial_transactions").insert({
      owner_address: address,
      kind: "kyc_verification_fee",
      work_delta: -KYC_FEE_WORK,
      note: `Human KYC Identity Verification ($1.00 USD / ${KYC_FEE_WORK} WORK)`,
    });
  } catch {}

  // 2. Generate initial tracking hash
  const attestation_hash = keccak256(
    toHex(`${address}|human_team|${input.fullName}|${input.country}|${Date.now()}`)
  );

  // 3. Insert KYC record with pending_review status
  const { data, error } = await supabaseAdmin
    .from("kyc_attestations")
    .insert({
      address,
      provider: "workchain_human_team",
      provider_id: input.idType,
      id_type: input.idType,
      attestation_hash,
      status: "pending_review",
      full_name: input.fullName.trim(),
      country: input.country.trim(),
      document_front_url: input.documentFrontUrl,
      document_back_url: input.documentBackUrl || null,
      selfie_url: input.selfieUrl,
      contact_handle: input.contactHandle?.trim() || null,
      fee_work: dynamicKycFee,
      tx_hash: input.txHash || null,
      created_at: new Date().toISOString(),
    } as any)
    .select("id, status")
    .single();

  if (error) {
    // Refund the fee if the application could not be recorded
    await supabaseAdmin
      .from("profiles")
      .update({ work_balance: currentBal })
      .eq("address", address);
    throw new Error(error.message);
  }

  return { success: true, id: data.id, status: data.status };
}


/**
 * Admin function: Lists all pending and processed KYC applications.
 */
export async function listAllKycSubmissions(): Promise<any[]> {
  const { data, error } = await supabaseAdmin
    .from("kyc_attestations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.warn("Error fetching KYC queue:", error.message);
    return [];
  }
  return data ?? [];
}

/**
 * Admin function: Approves a KYC submission and issues the official verified badge.
 */
export async function approveKycSubmission(submissionId: string, reviewer?: string): Promise<boolean> {
  const nowIso = new Date().toISOString();

  const { data: record, error: fetchErr } = await supabaseAdmin
    .from("kyc_attestations")
    .select("address, full_name, country")
    .eq("id", submissionId)
    .single();

  if (fetchErr || !record) throw new Error("KYC submission not found");

  const finalHash = keccak256(
    toHex(`VERIFIED|${record.address}|${record.full_name}|${record.country}|${nowIso}`)
  );

  // Update attestation
  await supabaseAdmin
    .from("kyc_attestations")
    .update({
      status: "active",
      attestation_hash: finalHash,
      verified_at: nowIso,
      rejection_reason: null,
      reviewed_by: reviewer ? norm(reviewer) : null,
      reviewed_at: nowIso,
    } as any)
    .eq("id", submissionId);

  // Update profile
  await supabaseAdmin
    .from("profiles")
    .update({
      kyc_verified_at: nowIso,
      kyc_attestation: finalHash,
      kyc_provider: "WorkChain Human Verification Team",
    })
    .eq("address", record.address);

  return true;
}

/**
 * Admin function: Rejects a KYC submission with a note.
 */
export async function rejectKycSubmission(
  submissionId: string,
  reason: string,
  reviewer?: string,
): Promise<boolean> {
  const nowIso = new Date().toISOString();
  await supabaseAdmin
    .from("kyc_attestations")
    .update({
      status: "rejected",
      rejection_reason: reason || "Document unreadable or invalid selfie proof.",
      reviewed_by: reviewer ? norm(reviewer) : null,
      reviewed_at: nowIso,
    } as any)
    .eq("id", submissionId);

  return true;
}

/**
 * Admin function: Revokes an already-approved attestation and clears the profile badge.
 */
export async function revokeKycSubmission(
  submissionId: string,
  reason: string,
  reviewer?: string,
): Promise<boolean> {
  const nowIso = new Date().toISOString();

  const { data: record } = await supabaseAdmin
    .from("kyc_attestations")
    .select("address")
    .eq("id", submissionId)
    .maybeSingle();

  await supabaseAdmin
    .from("kyc_attestations")
    .update({
      status: "revoked",
      revoked_at: nowIso,
      rejection_reason: reason || "Attestation revoked by review team.",
      reviewed_by: reviewer ? norm(reviewer) : null,
      reviewed_at: nowIso,
    } as any)
    .eq("id", submissionId);

  if (record?.address) {
    await supabaseAdmin
      .from("profiles")
      .update({
        kyc_verified_at: null,
        kyc_attestation: null,
        kyc_provider: null,
      } as any)
      .eq("address", record.address);
  }

  return true;
}

