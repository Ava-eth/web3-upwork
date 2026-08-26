import { verifyMessage, isAddress, getAddress } from "viem";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type AdminAuth = {
  address: string;
  message: string;
  signature: `0x${string}`;
};

const norm = (a: string) => a.trim().toLowerCase();

export async function isAdminWallet(address: string): Promise<boolean> {
  const normalized = norm(address);
  const { data: row } = await supabaseAdmin
    .from("admin_wallets")
    .select("address")
    .eq("address", normalized)
    .maybeSingle();
  if (row) return true;
  const envList = (process.env.ADMIN_WALLETS ?? "")
    .split(",")
    .map((a) => norm(a))
    .filter(Boolean);
  return envList.includes(normalized);
}

export async function verifyAdminAuth(auth: AdminAuth): Promise<string> {
  if (!isAddress(auth.address)) throw new Error("Invalid address");
  const normalized = norm(auth.address);
  if (!(await isAdminWallet(normalized))) throw new Error("Not an admin wallet");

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

export type ThreadRole = "client" | "freelancer" | "admin" | "none";

export type JobParty = {
  id: string;
  title: string;
  client_address: string;
  assigned_freelancer: string | null;
  escrow_state: string | null;
  budget_usdc: number | null;
  funded_amount_usdc: number | null;
};

export async function loadJob(jobId: string): Promise<JobParty> {
  const { data, error } = await supabaseAdmin
    .from("jobs")
    .select("id, title, client_address, assigned_freelancer, escrow_state, budget_usdc, funded_amount_usdc")
    .eq("id", jobId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Job not found");
  return data as JobParty;
}

export async function resolveRole(job: JobParty, viewer: string): Promise<ThreadRole> {
  const v = norm(viewer);
  if (norm(job.client_address) === v) return "client";
  if (job.assigned_freelancer && norm(job.assigned_freelancer) === v) return "freelancer";
  if (await isAdminWallet(v)) return "admin";
  return "none";
}

export async function getOpenAppeal(jobId: string) {
  const { data } = await supabaseAdmin
    .from("appeals")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}

export async function getThread(jobId: string, viewer: string) {
  const job = await loadJob(jobId);
  const role = await resolveRole(job, viewer);
  const appeal = await getOpenAppeal(jobId);
  const appealOpen = !!appeal && appeal.status !== "resolved" && appeal.status !== "dismissed";

  // Admins can only see the thread once an appeal exists for the job.
  if (role === "none" || (role === "admin" && !appeal)) {
    return {
      role: "none" as ThreadRole,
      messages: [],
      appeal: null,
      appealOpen: false,
      job: null,
      evidence: [],
    };
  }

  const { data: messages, error } = await supabaseAdmin
    .from("job_messages")
    .select("*")
    .eq("job_id", jobId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);

  type EvidenceRow = {
    id: string;
    appeal_id: string;
    submitter_address: string;
    title: string;
    description: string | null;
    url: string | null;
    created_at: string;
  };
  let evidence: EvidenceRow[] = [];
  if (appeal) {
    const { data: ev } = await supabaseAdmin
      .from("appeal_evidence")
      .select("*")
      .eq("appeal_id", appeal.id)
      .order("created_at", { ascending: true });
    evidence = (ev ?? []) as EvidenceRow[];
  }

  return { role, messages: messages ?? [], appeal, appealOpen, job, evidence };
}

export async function postMessage(input: {
  jobId: string;
  sender: string;
  body: string;
  attachmentUrl?: string | null;
}) {
  const job = await loadJob(input.jobId);
  const role = await resolveRole(job, input.sender);
  const appeal = await getOpenAppeal(input.jobId);
  if (role === "none") throw new Error("You are not a party to this contract");
  if (role === "admin" && !appeal) throw new Error("Admins can only join after an appeal is opened");
  const body = input.body.trim();
  if (!body) throw new Error("Message cannot be empty");
  if (body.length > 4000) throw new Error("Message is too long");

  const { error } = await supabaseAdmin.from("job_messages").insert({
    job_id: input.jobId,
    appeal_id: appeal?.id ?? null,
    sender_address: norm(input.sender),
    sender_role: role,
    body,
    attachment_url: input.attachmentUrl || null,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function openAppealRecord(input: {
  jobId: string;
  actor: string;
  appealType: string;
  reason: string;
}) {
  const job = await loadJob(input.jobId);
  const role = await resolveRole(job, input.actor);
  if (role !== "client" && role !== "freelancer") {
    throw new Error("Only the client or the assigned freelancer can open an appeal");
  }
  const existing = await getOpenAppeal(input.jobId);
  if (existing && existing.status !== "resolved" && existing.status !== "dismissed") {
    throw new Error("An appeal is already open for this contract");
  }
  const reason = input.reason.trim();
  if (reason.length < 20) throw new Error("Please describe the dispute in at least 20 characters");

  const { data, error } = await supabaseAdmin
    .from("appeals")
    .insert({
      job_id: input.jobId,
      opened_by: norm(input.actor),
      client_address: norm(job.client_address),
      freelancer_address: job.assigned_freelancer ? norm(job.assigned_freelancer) : null,
      appeal_type: input.appealType,
      reason,
      status: "open",
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);

  await supabaseAdmin
    .from("jobs")
    .update({ escrow_state: "disputed", status: "disputed" })
    .eq("id", input.jobId);

  await supabaseAdmin.from("escrow_events").insert({
    job_id: input.jobId,
    from_state: job.escrow_state ?? "unknown",
    to_state: "disputed",
    actor_address: norm(input.actor),
    notes: reason,
  });

  await supabaseAdmin.from("job_messages").insert({
    job_id: input.jobId,
    appeal_id: data.id,
    sender_address: norm(input.actor),
    sender_role: role,
    body: `Appeal opened (${input.appealType.replace(/_/g, " ")}). A WORK CHAIN reviewer has been added to this conversation.`,
    is_system: true,
  });

  return { appeal: data };
}

export async function addEvidenceRecord(input: {
  appealId: string;
  submitter: string;
  title: string;
  description?: string;
  url?: string;
}) {
  const { data: appeal, error: aErr } = await supabaseAdmin
    .from("appeals")
    .select("*")
    .eq("id", input.appealId)
    .maybeSingle();
  if (aErr) throw new Error(aErr.message);
  if (!appeal) throw new Error("Appeal not found");
  const job = await loadJob(appeal.job_id);
  const role = await resolveRole(job, input.submitter);
  if (role === "none") throw new Error("You are not a party to this appeal");

  const { error } = await supabaseAdmin.from("appeal_evidence").insert({
    appeal_id: input.appealId,
    submitter_address: norm(input.submitter),
    title: input.title.trim(),
    description: input.description?.trim() || null,
    url: input.url?.trim() || null,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function listAppealsForViewer(viewer: string) {
  const v = norm(viewer);
  if (await isAdminWallet(v)) {
    const { data, error } = await supabaseAdmin
      .from("appeals")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return { isAdmin: true, appeals: data ?? [] };
  }
  const { data, error } = await supabaseAdmin
    .from("appeals")
    .select("*")
    .or(`client_address.eq.${v},freelancer_address.eq.${v}`)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  return { isAdmin: false, appeals: data ?? [] };
}

export async function adminUpdateAppeal(input: {
  auth: AdminAuth;
  appealId: string;
  status?: string;
  resolution?: string;
  clientRefundPercent?: number;
  freelancerPaymentPercent?: number;
}) {
  const admin = await verifyAdminAuth(input.auth);
  const { data: appeal } = await supabaseAdmin
    .from("appeals")
    .select("*")
    .eq("id", input.appealId)
    .maybeSingle();
  if (!appeal) throw new Error("Appeal not found");

  const patch: Record<string, unknown> = { assigned_admin: admin };
  if (input.status) patch.status = input.status;
  if (input.resolution !== undefined) patch.resolution = input.resolution;
  if (input.clientRefundPercent !== undefined) patch.resolution_client_refund_percent = input.clientRefundPercent;
  if (input.freelancerPaymentPercent !== undefined)
    patch.resolution_freelancer_payment_percent = input.freelancerPaymentPercent;

  const resolving = input.status === "resolved";
  if (resolving) patch.resolved_at = new Date().toISOString();

  const { error } = await supabaseAdmin
    .from("appeals")
    .update(patch as never)
    .eq("id", input.appealId);
  if (error) throw new Error(error.message);

  if (resolving) {
    const freelancerPct = Number(input.freelancerPaymentPercent ?? 0);
    const nextState = freelancerPct > 0 ? "released" : "cancelled";
    await supabaseAdmin
      .from("jobs")
      .update({
        escrow_state: nextState,
        status: nextState === "released" ? "completed" : "cancelled",
        released_at: nextState === "released" ? new Date().toISOString() : null,
      })
      .eq("id", appeal.job_id);
    await supabaseAdmin.from("escrow_events").insert({
      job_id: appeal.job_id,
      from_state: "disputed",
      to_state: nextState,
      actor_address: admin,
      notes: input.resolution ?? "Appeal resolved by reviewer",
    });
    await supabaseAdmin.from("job_messages").insert({
      job_id: appeal.job_id,
      appeal_id: appeal.id,
      sender_address: admin,
      sender_role: "admin",
      body: `Appeal resolved: freelancer ${freelancerPct}% / client refund ${Number(
        input.clientRefundPercent ?? 0,
      )}%. ${input.resolution ?? ""}`.trim(),
      is_system: true,
    });
  }

  return { ok: true };
}

export async function adminPostMessage(input: { auth: AdminAuth; jobId: string; body: string }) {
  const admin = await verifyAdminAuth(input.auth);
  const appeal = await getOpenAppeal(input.jobId);
  if (!appeal) throw new Error("No appeal on this contract");
  const body = input.body.trim();
  if (!body) throw new Error("Message cannot be empty");
  const { error } = await supabaseAdmin.from("job_messages").insert({
    job_id: input.jobId,
    appeal_id: appeal.id,
    sender_address: admin,
    sender_role: "admin",
    body,
  });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export type InboxThread = {
  job_id: string;
  title: string;
  role: "client" | "freelancer";
  counterparty: string | null;
  escrow_state: string | null;
  appeal_open: boolean;
  last_message: string | null;
  last_message_at: string | null;
  message_count: number;
};

/** Top-level inbox: every contract conversation the viewer is a party to. */
export async function listThreadsForViewer(viewer: string): Promise<InboxThread[]> {
  if (!viewer) return [];
  const v = norm(viewer);
  try {
    const { data: jobs, error } = await supabaseAdmin
      .from("jobs")
      .select("id, title, client_address, assigned_freelancer, escrow_state")
      .or(`client_address.eq.${v},assigned_freelancer.eq.${v}`)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.warn("listThreadsForViewer DB error:", error.message);
      return [];
    }

    const rows = (jobs ?? []) as {
      id: string;
      title: string;
      client_address: string;
      assigned_freelancer: string | null;
      escrow_state: string | null;
    }[];
    if (rows.length === 0) return [];

    const ids = rows.map((r) => r.id);
    const { data: msgs } = await supabaseAdmin
      .from("job_messages")
      .select("job_id, body, created_at")
      .in("job_id", ids)
      .order("created_at", { ascending: false });

    const { data: appeals } = await supabaseAdmin
      .from("appeals")
      .select("job_id, status")
      .in("job_id", ids);

    const byJob = new Map<string, { body: string; created_at: string }[]>();
    for (const m of (msgs ?? []) as { job_id: string; body: string; created_at: string }[]) {
      const list = byJob.get(m.job_id) ?? [];
      list.push(m);
      byJob.set(m.job_id, list);
    }
    const openAppeals = new Set(
      ((appeals ?? []) as { job_id: string; status: string }[])
        .filter((a) => a.status !== "resolved" && a.status !== "dismissed")
        .map((a) => a.job_id),
    );

    const list = rows.map((r) => {
      const list = byJob.get(r.id) ?? [];
      const role = norm(r.client_address) === v ? ("client" as const) : ("freelancer" as const);
      return {
        job_id: r.id,
        title: r.title,
        role,
        counterparty: role === "client" ? r.assigned_freelancer : r.client_address,
        escrow_state: r.escrow_state,
        appeal_open: openAppeals.has(r.id),
        last_message: list[0]?.body ?? null,
        last_message_at: list[0]?.created_at ?? null,
        message_count: list.length,
      };
    });

    return list.sort((a, b) => {
      const ta = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
      const tb = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
      return tb - ta;
    });
  } catch (err) {
    console.warn("Error fetching inbox threads:", err);
    return [];
  }
}
