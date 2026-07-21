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

// ---------- Email campaigns ----------

export const listCampaigns = createServerFn({ method: "POST" })
  .inputValidator((data: { auth: AdminAuth }) => data)
  .handler(async ({ data }) => {
    await verifyAdminAuth(data.auth);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("email_campaigns")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return { campaigns: rows ?? [] };
  });

export const saveCampaign = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      auth: AdminAuth;
      id?: string;
      name: string;
      subject: string;
      html: string;
      recipients: string[];
    }) => data,
  )
  .handler(async ({ data }) => {
    await verifyAdminAuth(data.auth);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = {
      name: data.name,
      subject: data.subject,
      html: data.html,
      recipients: data.recipients,
    };
    if (data.id) {
      const { data: row, error } = await supabaseAdmin
        .from("email_campaigns")
        .update(payload)
        .eq("id", data.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { campaign: row };
    }
    const { data: row, error } = await supabaseAdmin
      .from("email_campaigns")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { campaign: row };
  });

export const sendCampaign = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      auth: AdminAuth;
      id?: string;
      subject: string;
      html: string;
      recipients: string[];
      fromName?: string;
      fromAddress?: string;
      noReply?: boolean;
      replyTo?: string;
    }) => data,
  )
  .handler(async ({ data }) => {
    await verifyAdminAuth(data.auth);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { EmailAPIError, sendLovableEmail } = await import("@lovable.dev/email-js");

    const apiKey = process.env.LOVABLE_API_KEY;

    // Must match the verified sender subdomain delegated to Lovable's nameservers.
    const SENDER_DOMAIN = "trust.revoke.support";
    const FROM_DOMAIN = "revoke.support";
    const fromName = data.fromName ?? "Revoke";
    const localPart = data.noReply ? "noreply" : "trust";
    const fromAddress =
      data.fromAddress ?? `${fromName} <${localPart}@${FROM_DOMAIN}>`;
    const replyTo = data.noReply
      ? undefined
      : (data.replyTo?.trim() || `trust@${FROM_DOMAIN}`);
    const subject = data.subject.replace(/\s+/g, " ").trim();

    if (!subject) {
      throw new Error("Subject line is required before sending.");
    }


    let sent = 0;
    let fallbackUsed = 0;
    const failures: { to: string; error: string }[] = [];

    const resendKey = process.env.RESEND_API_KEY;
    const resendFrom = process.env.RESEND_FROM || fromAddress;
    const brevoKey = process.env.BREVO_API_KEY;
    const lovableKey = process.env.LOVABLE_API_KEY;
    const brevoFrom = process.env.BREVO_FROM || fromAddress;
    const plainText = data.html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    // Add clicktracking="off" to every anchor so Brevo does not rewrite links.
    const htmlNoTracking = data.html.replace(
      /<a\b([^>]*)>/gi,
      (_m, attrs) => `<a${/clicktracking=/i.test(attrs) ? attrs : `${attrs} clicktracking="off"`}>`,
    );

    // Parse "Name <email@x>" or bare "email@x" into Brevo's {name,email} shape
    function parseAddress(input: string): { name?: string; email: string } {
      const m = input.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
      if (m) return { name: m[1] || undefined, email: m[2] };
      return { email: input.trim() };
    }

    async function sendViaResend(to: string): Promise<void> {
      if (!resendKey) throw new Error("RESEND_API_KEY not configured");
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [to],
          subject,
          html: data.html,
          text: plainText,
          ...(replyTo ? { reply_to: replyTo } : {}),
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Resend ${res.status}: ${body}`);
      }
    }

    async function sendViaBrevo(to: string): Promise<void> {
      if (!brevoKey) throw new Error("BREVO_API_KEY not configured");
      if (!lovableKey) throw new Error("LOVABLE_API_KEY not configured");
      const res = await fetch("https://connector-gateway.lovable.dev/brevo/smtp/email", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${lovableKey}`,
          "X-Connection-Api-Key": brevoKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: parseAddress(brevoFrom),
          to: [{ email: to }],
          subject,
          htmlContent: htmlNoTracking,
          textContent: plainText,
          ...(replyTo ? { replyTo: parseAddress(replyTo) } : {}),
          // Disable Brevo click/open tracking so links point at the real URL
          // (otherwise Brevo rewrites them through *.sendibt3.com).
          params: { disableTracking: true },
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Brevo ${res.status}: ${body}`);
      }
    }

    for (const to of data.recipients) {
      const attemptErrors: string[] = [];
      let delivered = false;

      // Primary: Lovable
      if (apiKey) {
        try {
          await sendLovableEmail(
            {
              to,
              from: fromAddress,
              sender_domain: SENDER_DOMAIN,
              subject,
              html: data.html,
              text: plainText,
              purpose: "transactional",
              label: data.id ?? "campaign",
              idempotency_key: `${data.id ?? "adhoc"}-${to}`,
              ...(replyTo ? { reply_to: replyTo } : {}),
            },
            { apiKey, sendUrl: process.env.LOVABLE_SEND_URL },
          );
          sent += 1;
          delivered = true;
        } catch (e) {
          const msg =
            e instanceof EmailAPIError
              ? `${e.code}: ${e.message}`
              : e instanceof Error
                ? e.message
                : String(e);
          attemptErrors.push(`lovable: ${msg}`);
        }
      }

      // Fallback 1: Brevo
      if (!delivered && brevoKey) {
        try {
          await sendViaBrevo(to);
          sent += 1;
          fallbackUsed += 1;
          delivered = true;
        } catch (e) {
          attemptErrors.push(`brevo: ${e instanceof Error ? e.message : String(e)}`);
        }
      }

      // Fallback 2: Resend
      if (!delivered && resendKey) {
        try {
          await sendViaResend(to);
          sent += 1;
          fallbackUsed += 1;
          delivered = true;
        } catch (e) {
          attemptErrors.push(`resend: ${e instanceof Error ? e.message : String(e)}`);
        }
      }

      if (!delivered) {
        const err = attemptErrors.join(" | ") || "no provider configured";
        console.error(`[sendCampaign] delivery failed for ${to}: ${err}`);
        failures.push({ to, error: err });
      }
    }




    if (data.id) {
      await supabaseAdmin
        .from("email_campaigns")
        .update({ status: "sent", sent_count: sent, sent_at: new Date().toISOString() })
        .eq("id", data.id);
    }

    return { sent, failed: failures.length, failures, fallbackUsed };

  });


// ---------- Admin wallet management ----------

export const listAdmins = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("admin_wallets")
    .select("id, address, label, added_by, is_master, created_at")
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return { admins: data ?? [] };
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


// ---------- Email templates ----------

export const listTemplates = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("email_templates")
    .select("*")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return { templates: data ?? [] };
});

export const saveTemplate = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      auth: AdminAuth;
      id?: string;
      name: string;
      subject: string;
      blocks: unknown;
      theme: unknown;
    }) => data,
  )
  .handler(async ({ data }) => {
    const caller = await verifyAdminAuth(data.auth);
    if (!data.name.trim()) throw new Error("Template name required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const payload = {
      name: data.name.trim(),
      subject: data.subject,
      blocks: data.blocks as never,
      theme: data.theme as never,
    };
    if (data.id) {
      const { data: row, error } = await supabaseAdmin
        .from("email_templates")
        .update(payload)
        .eq("id", data.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { template: row };
    }
    const { data: row, error } = await supabaseAdmin
      .from("email_templates")
      .insert({ ...payload, created_by: caller })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { template: row };
  });

export const deleteTemplate = createServerFn({ method: "POST" })
  .inputValidator((data: { auth: AdminAuth; id: string }) => data)
  .handler(async ({ data }) => {
    await verifyAdminAuth(data.auth);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("email_templates")
      .delete()
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
