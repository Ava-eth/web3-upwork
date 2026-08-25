import { createServerFn } from "@tanstack/react-start";
import { verifyMessage, isAddress, getAddress } from "viem";

/** Extract the caller's admin credential and verify it. */
async function verifyAdminAuth(auth: {
  address: string;
  message: string;
  signature: `0x${string}`;
}): Promise<string> {
  if (!isAddress(auth.address)) throw new Error("Invalid address");
  const normalized = auth.address.toLowerCase();

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: row, error } = await supabaseAdmin
    .from("admin_wallets")
    .select("address")
    .eq("address", normalized)
    .maybeSingle();
  if (error) throw new Error(error.message);

  // Fallback to env allowlist (bootstrap safety net)
  const envList = (process.env.ADMIN_WALLETS ?? "")
    .split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean);

  if (!row && !envList.includes(normalized)) {
    throw new Error("Not an admin wallet");
  }

  // Message must contain a timestamp within the last 10 minutes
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


type AdminAuth = {
  address: string;
  message: string;
  signature: `0x${string}`;
};

// ---------- Support submissions ----------

export const listSupportSubmissions = createServerFn({ method: "POST" })
  .inputValidator((data: { auth: AdminAuth }) => data)
  .handler(async ({ data }) => {
    await verifyAdminAuth(data.auth);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("support_submissions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return { submissions: rows ?? [] };
  });

// ---------- Admin wallet management ----------

export const listAdmins = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("admin_wallets")
      .select("id, address, label, added_by, is_master, created_at")
      .order("created_at", { ascending: true });
    if (error) console.error("listAdmins DB error:", error.message);
    return { admins: data ?? [] };
  } catch (e: any) {
    console.error("listAdmins error:", e?.message);
    return { admins: [] };
  }
});

export const addAdmin = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { auth: AdminAuth; address: string; label?: string }) => data,
  )
  .handler(async ({ data }) => {
    const caller = await verifyAdminAuth(data.auth);
    if (!isAddress(data.address)) throw new Error("Invalid address");
    const normalized = data.address.toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("admin_wallets")
      .insert({
        address: normalized,
        label: data.label?.trim() || null,
        added_by: caller,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { admin: row };
  });

export const removeAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: { auth: AdminAuth; id: string }) => data)
  .handler(async ({ data }) => {
    const caller = await verifyAdminAuth(data.auth);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Only master admins can remove other admins
    const { data: me, error: meErr } = await supabaseAdmin
      .from("admin_wallets")
      .select("is_master")
      .eq("address", caller)
      .maybeSingle();
    if (meErr) throw new Error(meErr.message);
    if (!me?.is_master) throw new Error("Only a master admin can remove admins");

    // Prevent removing another master admin (or the last admin)
    const { data: target, error: tErr } = await supabaseAdmin
      .from("admin_wallets")
      .select("address, is_master")
      .eq("id", data.id)
      .maybeSingle();
    if (tErr) throw new Error(tErr.message);
    if (!target) throw new Error("Admin not found");
    if (target.is_master && target.address !== caller) {
      throw new Error("Cannot remove another master admin");
    }

    const { count } = await supabaseAdmin
      .from("admin_wallets")
      .select("*", { count: "exact", head: true });
    if ((count ?? 0) <= 1) throw new Error("Cannot remove the last admin");

    const { error } = await supabaseAdmin
      .from("admin_wallets")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
