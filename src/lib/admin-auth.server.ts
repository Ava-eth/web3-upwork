import { verifyMessage, isAddress, getAddress } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type AdminAuth = {
  address: string;
  message: string;
  signature: `0x${string}`;
};

/** Verifies a signed admin credential and returns the normalized admin address. */
export async function verifyAdminAuth(auth: AdminAuth): Promise<string> {
  if (!auth || !isAddress(auth.address)) throw new Error("Invalid address");
  const normalized = auth.address.toLowerCase();

  const { data: row, error } = await supabaseAdmin
    .from("admin_wallets")
    .select("address")
    .eq("address", normalized)
    .maybeSingle();
  if (error) throw new Error(error.message);

  const envList = (process.env['ADMIN_WALLETS'] ?? "")
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean);

  if (!row && !envList.includes(normalized)) {
    throw new Error("Not an admin wallet");
  }

  const tsMatch = auth.message.match(/ts=(\d+)/);
  if (!tsMatch) throw new Error("Malformed auth message");
  const ts = Number(tsMatch[1]);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 10 * 60 * 1000) {
    throw new Error("Auth message expired — please re-authenticate");
  }

  const valid = await verifyMessage({
    address: getAddress(auth.address),
    message: auth.message,
    signature: auth.signature,
  });
  if (!valid) throw new Error("Invalid signature");
  return normalized;
}
