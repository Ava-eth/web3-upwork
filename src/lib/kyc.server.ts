import { verifyMessage, isAddress, getAddress, keccak256, toHex } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const norm = (a: string) => a.trim().toLowerCase();

export type WalletAuth = {
  address: string;
  message: string;
  signature: `0x${string}`;
};

export type KycAttestation = {
  id: string;
  address: string;
  provider: string;
  provider_id: string | null;
  attestation_hash: string;
  status: string;
  verified_at: string;
  expires_at: string | null;
  revoked_at: string | null;
};

export const KYC_PROVIDERS = ["sumsub", "persona", "synaps", "workchain-mock"] as const;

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

export async function getAttestation(address: string): Promise<KycAttestation | null> {
  const { data, error } = await supabaseAdmin
    .from("kyc_attestations")
    .select("id, address, provider, provider_id, attestation_hash, status, verified_at, expires_at, revoked_at")
    .eq("address", norm(address))
    .order("verified_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as KycAttestation | null) ?? null;
}

/**
 * Mock attestation issuance. A real provider callback replaces this later; the
 * document reference is only ever hashed, never persisted or logged.
 */
export async function issueAttestation(input: {
  auth: WalletAuth;
  provider: string;
  fullName: string;
  country: string;
  documentRef: string;
}): Promise<KycAttestation> {
  const address = await verifyWalletAuth(input.auth);

  if (!KYC_PROVIDERS.includes(input.provider as (typeof KYC_PROVIDERS)[number])) {
    throw new Error("Unsupported provider");
  }
  const fullName = input.fullName.trim();
  const country = input.country.trim();
  const documentRef = input.documentRef.trim();
  if (fullName.length < 2 || fullName.length > 120) throw new Error("Enter your full legal name");
  if (country.length < 2 || country.length > 60) throw new Error("Enter a valid country");
  if (documentRef.length < 4 || documentRef.length > 80) throw new Error("Enter a valid document reference");

  const nonce = crypto.randomUUID();
  const attestation_hash = keccak256(
    toHex(`${address}|${input.provider}|${fullName}|${country}|${documentRef}|${nonce}`),
  );
  const verified_at = new Date().toISOString();

  // Attestations are wallet-bound; the profile row must exist for the FK.
  const { error: profileError } = await supabaseAdmin
    .from("profiles")
    .upsert({ address }, { onConflict: "address" });
  if (profileError) throw new Error(profileError.message);

  // One live attestation per wallet — retire any previous one.
  await supabaseAdmin
    .from("kyc_attestations")
    .update({ status: "revoked", revoked_at: verified_at })
    .eq("address", address)
    .eq("status", "active");

  const { data, error } = await supabaseAdmin
    .from("kyc_attestations")
    .insert({
      address,
      provider: input.provider,
      provider_id: nonce,
      attestation_hash,
      status: "active",
      verified_at,
    })
    .select("id, address, provider, provider_id, attestation_hash, status, verified_at, expires_at, revoked_at")
    .single();
  if (error) throw new Error(error.message);

  const { error: syncError } = await supabaseAdmin
    .from("profiles")
    .update({
      kyc_attestation: attestation_hash,
      kyc_provider: input.provider,
      kyc_verified_at: verified_at,
    })
    .eq("address", address);
  if (syncError) throw new Error(syncError.message);

  return data as KycAttestation;
}

export async function revokeAttestation(auth: WalletAuth): Promise<{ ok: true }> {
  const address = await verifyWalletAuth(auth);
  const now = new Date().toISOString();

  const { error } = await supabaseAdmin
    .from("kyc_attestations")
    .update({ status: "revoked", revoked_at: now })
    .eq("address", address)
    .eq("status", "active");
  if (error) throw new Error(error.message);

  const { error: syncError } = await supabaseAdmin
    .from("profiles")
    .update({ kyc_attestation: null, kyc_provider: null, kyc_verified_at: null })
    .eq("address", address);
  if (syncError) throw new Error(syncError.message);

  return { ok: true };
}
