import { verifyMessage, isAddress, getAddress } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const BOOTSTRAP_ADMIN_WALLETS = [
  "0x8Df0934c360A534f720f9A1dbE2Cae780c05B432",
  "0xC928E0e89F1267A5bd7bF900536884441D4b8E30",
  "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
].map((a) => a.toLowerCase());

export type AdminAuth = {
  address: string;
  message: string;
  signature: `0x${string}`;
};

/** Verifies a signed admin credential and returns the normalized admin address. */
export async function verifyAdminAuth(auth: AdminAuth): Promise<string> {
  if (!auth || !isAddress(auth.address)) throw new Error("Invalid address");
  const normalized = auth.address.toLowerCase();

  // 1. Check bootstrap list
  const isBootstrap = BOOTSTRAP_ADMIN_WALLETS.includes(normalized);

  // 2. Check DB
  let isDbAdmin = false;
  try {
    const { data: row } = await supabaseAdmin
      .from("admin_wallets")
      .select("address")
      .eq("address", normalized)
      .maybeSingle();
    if (row) isDbAdmin = true;
  } catch {}

  // 3. Check ENV
  const envList = (process.env['ADMIN_WALLETS'] ?? "")
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean);
  const isEnvAdmin = envList.includes(normalized);

  if (!isBootstrap && !isDbAdmin && !isEnvAdmin) {
    throw new Error("Not an admin wallet");
  }

  // 4. Check timestamp (allow up to 60 mins for smooth UX)
  const tsMatch = auth.message.match(/ts=(\d+)/);
  if (!tsMatch) throw new Error("Malformed auth message");
  const ts = Number(tsMatch[1]);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 60 * 60 * 1000) {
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
