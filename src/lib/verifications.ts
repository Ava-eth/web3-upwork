import { supabase } from "@/integrations/supabase/client";

export type VerificationType =
  | "github"
  | "ens"
  | "email"
  | "phone"
  | "kyc"
  | "identity"
  | "developer"
  | "company";

export type Verification = {
  id: string;
  user_address: string;
  verification_type: VerificationType;
  verified: boolean;
  verification_data: Record<string, any>;
  verified_at: string | null;
  expires_at: string | null;
  provider: string | null;
  provider_id: string | null;
  created_at: string;
  updated_at: string;
};

// Get all verifications for a user
export async function getUserVerifications(address: string): Promise<Verification[]> {
  const { data, error } = await supabase
    .from("verifications")
    .select("*")
    .eq("user_address", address.toLowerCase())
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data as Verification[];
}

// Get specific verification
export async function getVerification(
  address: string,
  type: VerificationType
): Promise<Verification | null> {
  const { data, error } = await supabase
    .from("verifications")
    .select("*")
    .eq("user_address", address.toLowerCase())
    .eq("verification_type", type)
    .maybeSingle();

  if (error) throw error;
  return data as Verification | null;
}

// Create or update verification
export async function upsertVerification(input: {
  user_address: string;
  verification_type: VerificationType;
  verified: boolean;
  verification_data?: Record<string, any>;
  provider?: string;
  provider_id?: string;
  expires_at?: string;
}) {
  const { data, error } = await supabase
    .from("verifications")
    .upsert({
      ...input,
      user_address: input.user_address.toLowerCase(),
      verification_data: input.verification_data ?? {},
      verified_at: input.verified ? new Date().toISOString() : null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as Verification;
}

// Check if user has specific verification
export async function hasVerification(
  address: string,
  type: VerificationType
): Promise<boolean> {
  const verification = await getVerification(address, type);
  return verification?.verified ?? false;
}

// Get verification summary (for display)
export type VerificationSummary = {
  [key in VerificationType]?: boolean;
};

export async function getVerificationSummary(address: string): Promise<VerificationSummary> {
  const verifications = await getUserVerifications(address);
  const summary: VerificationSummary = {};

  verifications.forEach((v) => {
    summary[v.verification_type] = v.verified;
  });

  return summary;
}

// Remove expired verifications (to be called periodically)
export async function removeExpiredVerifications() {
  const { error } = await supabase
    .from("verifications")
    .update({ verified: false })
    .lt("expires_at", new Date().toISOString())
    .eq("verified", true);

  if (error) throw error;
}
