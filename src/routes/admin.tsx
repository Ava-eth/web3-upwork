import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useServerFn } from "@tanstack/react-start";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { SiteShell } from "@/components/site-layout";
import {
  EmailBuilder,
  renderEmailHtml,
  STARTER_BLOCKS,
  DEFAULT_THEME,
  type EmailBlock,
  type EmailTheme,
} from "@/components/email-builder";
import {
  addAdmin,
  deleteTemplate,
  listAdmins,
  listSupportSubmissions,
  listCampaigns,
  listTemplates,
  removeAdmin,
  saveCampaign,
  saveTemplate,
  sendCampaign,
} from "@/lib/admin.functions";




export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

type Tab = "campaigns" | "data" | "templates" | "settings";

function AdminPage() {
  const { isConnected, isAdmin, address } = useAdminAuth();
  const [tab, setTab] = useState<Tab>("campaigns");

  // Shared campaign draft state so Templates → "Use in campaign" can load it
  const [draftName, setDraftName] = useState("");
  const [draftSubject, setDraftSubject] = useState("");
  const [draftBlocks, setDraftBlocks] = useState<EmailBlock[]>(STARTER_BLOCKS);
  const [draftTheme, setDraftTheme] = useState<EmailTheme>(DEFAULT_THEME);

  const loadTemplateIntoDraft = (t: {
    name: string;
    subject: string;
    blocks: EmailBlock[];
    theme: EmailTheme;
  }) => {
    setDraftName(t.name);
    setDraftSubject(t.subject);
    setDraftBlocks(t.blocks);
    setDraftTheme(t.theme);
    setTab("campaigns");
  };

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1400px] px-6 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display font-bold text-3xl md:text-4xl">Admin</h1>
          <ConnectButton />
        </div>

        {!isConnected && (
          <Gate title="Connect your wallet" body="Only admin wallets can access this panel." />
        )}
        {isConnected && !isAdmin && (
          <Gate
            title="Not authorized"
            body={`The connected wallet (${address}) is not on the admin list.`}
          />
        )}
        {isAdmin && (
          <>
            <div className="flex gap-2 border-b border-border mb-6 overflow-x-auto">
              {(
                [
                  ["campaigns", "Send Campaign"],
                  ["data", "Check Data"],
                  ["templates", "Templates"],
                  ["settings", "Settings"],
                ] as [Tab, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={
                    "px-4 py-3 text-sm font-semibold whitespace-nowrap border-b-2 -mb-px transition " +
                    (tab === id
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground")
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === "campaigns" && (
              <CampaignsTab
                name={draftName}
                setName={setDraftName}
                subject={draftSubject}
                setSubject={setDraftSubject}
                blocks={draftBlocks}
                setBlocks={setDraftBlocks}
                theme={draftTheme}
                setTheme={setDraftTheme}
              />
            )}
            {tab === "data" && <DataTab />}
            {tab === "templates" && <TemplatesTab onUse={loadTemplateIntoDraft} />}
            {tab === "settings" && <SettingsTab />}
          </>
        )}
      </div>
    </SiteShell>

  );
}

function Gate({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-border p-8 text-center">
      <h2 className="font-display font-bold text-xl">{title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
      <div className="mt-4">
        <Link to="/" className="text-sm underline">
          ← Back to site
        </Link>
      </div>
    </div>
  );
}

function Placeholder({ title }: { title: string }) {
  return (
    <div className="rounded-xl border border-border p-10 text-center text-muted-foreground">
      {title} — coming soon.
    </div>
  );
}

// ---------- Campaigns tab ----------

type CampaignsTabProps = {
  name: string;
  setName: (v: string) => void;
  subject: string;
  setSubject: (v: string) => void;
  blocks: EmailBlock[];
  setBlocks: React.Dispatch<React.SetStateAction<EmailBlock[]>>;
  theme: EmailTheme;
  setTheme: React.Dispatch<React.SetStateAction<EmailTheme>>;
};

function CampaignsTab({
  name,
  setName,
  subject,
  setSubject,
  blocks,
  setBlocks,
  theme,
  setTheme,
}: CampaignsTabProps) {
  const { getAuth, signing } = useAdminAuth();
  const save = useServerFn(saveCampaign);
  const send = useServerFn(sendCampaign);
  const list = useServerFn(listCampaigns);
  const saveTpl = useServerFn(saveTemplate);

  const [recipientsText, setRecipientsText] = useState("");
  const [status, setStatus] = useState<string>("");
  const [campaigns, setCampaigns] = useState<Record<string, unknown>[]>([]);
  const [noReply, setNoReply] = useState(false);
  const [replyTo, setReplyTo] = useState("");


  const html = renderEmailHtml(blocks, theme);

  const parseRecipients = () =>
    recipientsText
      .split(/[\s,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => /^\S+@\S+\.\S+$/.test(s));

  const refresh = async () => {
    try {
      const auth = await getAuth();
      const res = await list({ data: { auth } });
      setCampaigns(res.campaigns as Record<string, unknown>[]);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  };

  const onSave = async () => {
    setStatus("Saving...");
    try {
      const auth = await getAuth();
      await save({
        data: { auth, name, subject, html, recipients: parseRecipients() },
      });
      setStatus("Draft saved.");
      refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  };

  const onSend = async () => {
    const recipients = parseRecipients();
    const cleanSubject = subject.replace(/\s+/g, " ").trim();
    if (!cleanSubject) {
      setStatus("Add a subject line before sending.");
      return;
    }
    if (recipients.length === 0) {
      setStatus("No valid recipient emails.");
      return;
    }
    if (!confirm(`Send "${cleanSubject}" to ${recipients.length} recipient(s)?`)) return;
    setStatus("Sending...");
    try {
      const auth = await getAuth();
      const res = await send({
        data: {
          auth,
          subject: cleanSubject,
          html,
          recipients,
          noReply,
          replyTo: noReply ? undefined : (replyTo.trim() || undefined),
        },
      });
      const detail = res.failures?.length
        ? ` — ${res.failures.map((f: { to: string; error: string }) => `${f.to}: ${f.error}`).join(" | ")}`
        : "";
      setStatus(`Sent ${res.sent} / ${recipients.length}. Failed: ${res.failed}.${detail}`);
      if (res.failures?.length) console.error("Campaign send failures:", res.failures);

      refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <div>
          <label className="text-xs font-semibold">Campaign name (internal)</label>
          <input
            className="w-full mt-1 rounded-md border border-border px-3 py-2 text-sm outline-none focus:border-foreground bg-background"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Q1 announcement"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Subject line</label>
          <input
            className="w-full mt-1 rounded-md border border-border px-3 py-2 text-sm outline-none focus:border-foreground bg-background"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Important update from Revoke"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">
            Recipients ({parseRecipients().length} valid)
          </label>
          <textarea
            className="w-full mt-1 rounded-md border border-border px-3 py-2 text-sm outline-none focus:border-foreground bg-background font-mono"
            rows={2}
            value={recipientsText}
            onChange={(e) => setRecipientsText(e.target.value)}
            placeholder="alice@example.com, bob@example.com"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-md border border-border p-3 bg-muted/20">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={noReply}
            onChange={(e) => setNoReply(e.target.checked)}
            className="h-4 w-4"
          />
          Send as no-reply
        </label>
        <div className="text-xs text-muted-foreground">
          {noReply
            ? "From: noreply@revoke.support — replies are not monitored."
            : "From: trust@revoke.support — recipients can reply."}
        </div>
        {!noReply && (
          <div className="flex-1 min-w-[220px]">
            <label className="text-xs font-semibold">Reply-To (optional)</label>
            <input
              className="w-full mt-1 rounded-md border border-border px-3 py-2 text-sm outline-none focus:border-foreground bg-background"
              value={replyTo}
              onChange={(e) => setReplyTo(e.target.value)}
              placeholder="trust@revoke.support"
            />
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-start">
        <div className="min-w-0">
          <div className="text-xs font-semibold mb-2">Email builder</div>
          <EmailBuilder blocks={blocks} setBlocks={setBlocks} theme={theme} setTheme={setTheme} />
        </div>
        <div className="min-w-0 lg:sticky lg:top-4">
          <div className="text-xs font-semibold mb-2">Live preview</div>
          <div className="rounded-md border border-border overflow-hidden">
            <div className="text-xs text-muted-foreground border-b border-border p-3 bg-muted/30">
              Subject: <span className="font-semibold text-foreground">{subject || "(none)"}</span>
            </div>
            <iframe
              title="Email preview"
              srcDoc={html}
              className="w-full h-[640px] bg-white block"
            />
          </div>
        </div>
      </div>


      <div className="flex flex-wrap gap-3 items-center">
        <button
          onClick={onSave}
          disabled={signing}
          className="rounded-md border border-foreground px-4 py-2 text-sm font-semibold hover:bg-foreground hover:text-background transition disabled:opacity-50"
        >
          Save draft
        </button>
        <button
          onClick={async () => {
            const tplName = prompt("Template name", name || "Untitled template");
            if (!tplName) return;
            setStatus("Saving template...");
            try {
              const auth = await getAuth();
              await saveTpl({
                data: { auth, name: tplName, subject, blocks, theme },
              });
              setStatus(`Template "${tplName}" saved.`);
            } catch (e) {
              setStatus(e instanceof Error ? e.message : String(e));
            }
          }}
          disabled={signing}
          className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted transition disabled:opacity-50"
        >
          Save as template
        </button>

        <button
          onClick={onSend}
          disabled={signing}
          className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-semibold hover:opacity-90 transition disabled:opacity-50"
        >
          Send now
        </button>
        <button
          onClick={refresh}
          className="rounded-md px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
        >
          Refresh list
        </button>
        {status && <div className="text-xs text-muted-foreground">{status}</div>}
      </div>

      <div>
        <h3 className="font-display font-bold text-lg">Past campaigns</h3>
        <div className="mt-3 grid md:grid-cols-2 gap-2">
          {campaigns.length === 0 && (
            <div className="text-sm text-muted-foreground">None yet. Click "Refresh list".</div>
          )}
          {campaigns.map((c) => (
            <div key={String(c.id)} className="rounded border border-border p-3 text-sm">
              <div className="font-semibold">{String(c.name)}</div>
              <div className="text-xs text-muted-foreground">
                {String(c.subject)} · {String(c.status)} · {String(c.sent_count)} sent
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


// ---------- Data tab ----------

function DataTab() {
  const { getAuth } = useAdminAuth();
  const listFn = useServerFn(listSupportSubmissions);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [status, setStatus] = useState("");

  const load = async () => {
    setStatus("Loading...");
    try {
      const auth = await getAuth();
      const res = await listFn({ data: { auth } });
      setRows(res.submissions as Record<string, unknown>[]);
      setStatus("");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    }
  };

  // Auto-load submissions as soon as the tab mounts.
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={load}
          className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-semibold hover:opacity-90 transition"
        >
          Reload
        </button>
        <span className="text-xs text-muted-foreground">{status}</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground border-b border-border">
            <tr>
              <th className="py-2 pr-4">When</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Message</th>
              <th className="py-2 pr-4">Wallet attempt</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="py-6 text-center text-muted-foreground">
                  No submissions yet.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={String(r.id)} className="border-b border-border align-top">
                <td className="py-3 pr-4 whitespace-nowrap text-xs text-muted-foreground">
                  {new Date(String(r.created_at)).toLocaleString()}
                </td>
                <td className="py-3 pr-4">{String(r.email ?? "—")}</td>
                <td className="py-3 pr-4 max-w-md whitespace-pre-wrap">
                  {String(r.message ?? "—")}
                </td>
                <td className="py-3 pr-4 font-mono text-xs">
                  {String(r.wallet_attempted ?? "—")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Settings tab ----------

type AdminRow = {
  id: string;
  address: string;
  label: string | null;
  added_by: string | null;
  is_master: boolean;
  created_at: string;
};


function SettingsTab() {
  const { getAuth, address: myAddress, signing } = useAdminAuth();
  const load = useServerFn(listAdmins);
  const add = useServerFn(addAdmin);
  const remove = useServerFn(removeAdmin);

  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [newAddress, setNewAddress] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      const res = await load();
      setAdmins((res.admins ?? []) as AdminRow[]);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Failed to load admins");
    }
  };

  // Load on mount
  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const handleAdd = async () => {
    setStatus("");
    if (!/^0x[a-fA-F0-9]{40}$/.test(newAddress.trim())) {
      setStatus("Enter a valid 0x wallet address");
      return;
    }
    setBusy(true);
    try {
      const auth = await getAuth();
      await add({
        data: { auth, address: newAddress.trim(), label: newLabel.trim() || undefined },
      });
      setNewAddress("");
      setNewLabel("");
      await refresh();
      setStatus("Admin added.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Failed to add admin");
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (id: string, address: string) => {
    if (address.toLowerCase() === (myAddress ?? "").toLowerCase()) {
      if (!confirm("This is your own wallet. Remove anyway?")) return;
    } else if (!confirm(`Remove admin ${address}?`)) {
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      const auth = await getAuth();
      await remove({ data: { auth, id } });
      await refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Failed to remove admin");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-border p-6">
        <h2 className="font-display font-bold text-xl mb-1">Admin wallets</h2>
        <p className="text-sm text-muted-foreground mb-5">
          Wallets listed here can access this admin panel. Adding or removing an
          admin requires a wallet signature from an existing admin.
        </p>

        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_auto] items-end">
          <div>
            <label className="text-xs font-semibold text-muted-foreground">
              Wallet address
            </label>
            <input
              value={newAddress}
              onChange={(e) => setNewAddress(e.target.value)}
              placeholder="0x…"
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground">
              Label (optional)
            </label>
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="e.g. Alice"
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <button
            onClick={handleAdd}
            disabled={busy || signing}
            className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition"
          >
            {busy || signing ? "…" : "+ Add admin"}
          </button>
        </div>

        {status && (
          <p className="mt-3 text-xs text-muted-foreground">{status}</p>
        )}
      </div>

      <div className="rounded-xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-semibold">Current admins ({admins.length})</h3>
          <button
            onClick={refresh}
            className="text-xs text-muted-foreground hover:text-foreground underline"
          >
            Refresh
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground border-b border-border">
              <tr>
                <th className="py-2 px-4">Address</th>
                <th className="py-2 px-4">Label</th>
                <th className="py-2 px-4">Added</th>
                <th className="py-2 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-muted-foreground">
                    No admins loaded yet.
                  </td>
                </tr>
              )}
              {(() => {
                const iAmMaster = admins.some(
                  (x) =>
                    x.is_master &&
                    x.address.toLowerCase() === (myAddress ?? "").toLowerCase(),
                );
                return admins.map((a) => {
                  const isMe =
                    a.address.toLowerCase() === (myAddress ?? "").toLowerCase();
                  const canRemove =
                    iAmMaster &&
                    admins.length > 1 &&
                    (!a.is_master || isMe);
                  return (
                    <tr key={a.id} className="border-b border-border last:border-0">
                      <td className="py-3 px-4 font-mono text-xs">
                        {a.address}
                        {isMe && (
                          <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase tracking-wider">
                            you
                          </span>
                        )}
                        {a.is_master && (
                          <span className="ml-2 rounded bg-foreground text-background px-1.5 py-0.5 text-[10px] uppercase tracking-wider">
                            master
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">{a.label ?? "—"}</td>
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(a.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleRemove(a.id, a.address)}
                          disabled={busy || !canRemove}
                          title={
                            !iAmMaster
                              ? "Only a master admin can remove admins"
                              : a.is_master && !isMe
                                ? "Cannot remove another master admin"
                                : undefined
                          }
                          className="text-xs text-red-500 hover:underline disabled:opacity-40 disabled:no-underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                });
              })()}

            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ---------- Templates tab ----------

type TemplateRow = {
  id: string;
  name: string;
  subject: string;
  blocks: EmailBlock[];
  theme: EmailTheme;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

function TemplatesTab({
  onUse,
}: {
  onUse: (t: { name: string; subject: string; blocks: EmailBlock[]; theme: EmailTheme }) => void;
}) {
  const { getAuth, signing } = useAdminAuth();
  const load = useServerFn(listTemplates);
  const del = useServerFn(deleteTemplate);

  const [templates, setTemplates] = useState<TemplateRow[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const refresh = async () => {
    try {
      const res = await load();
      setTemplates((res.templates ?? []) as TemplateRow[]);
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Failed to load templates");
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete template "${name}"?`)) return;
    setBusy(true);
    setStatus("");
    try {
      const auth = await getAuth();
      await del({ data: { auth, id } });
      await refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const preview = templates.find((t) => t.id === previewId);
  const previewHtml = preview
    ? renderEmailHtml(preview.blocks, preview.theme)
    : "";

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display font-bold text-xl mb-1">Saved templates</h2>
            <p className="text-sm text-muted-foreground">
              Templates you saved from the campaign builder. Use one to load its
              subject, layout, and theme into a new campaign.
            </p>
          </div>
          <button
            onClick={refresh}
            className="text-xs text-muted-foreground hover:text-foreground underline"
          >
            Refresh
          </button>
        </div>
        {status && (
          <p className="mt-3 text-xs text-muted-foreground">{status}</p>
        )}
      </div>

      {templates.length === 0 ? (
        <div className="rounded-xl border border-border p-10 text-center text-muted-foreground text-sm">
          No templates yet. In <span className="font-semibold">Send Campaign</span>,
          design an email and click <span className="font-semibold">Save as template</span>.
        </div>
      ) : (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-start">
          <div className="min-w-0 space-y-3">
            {templates.map((t) => {
              const active = previewId === t.id;
              return (
                <div
                  key={t.id}
                  className={
                    "rounded-lg border p-4 transition " +
                    (active
                      ? "border-foreground bg-muted/40"
                      : "border-border hover:border-foreground/40")
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      onClick={() => setPreviewId(t.id)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="font-semibold truncate">{t.name}</div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">
                        {t.subject || "(no subject)"}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-1">
                        Updated {new Date(t.updated_at).toLocaleDateString()}
                      </div>
                    </button>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button
                      onClick={() =>
                        onUse({
                          name: t.name,
                          subject: t.subject,
                          blocks: t.blocks,
                          theme: t.theme,
                        })
                      }
                      className="rounded-md bg-foreground text-background px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition"
                    >
                      Use in campaign
                    </button>
                    <button
                      onClick={() => setPreviewId(t.id)}
                      className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
                    >
                      Preview
                    </button>
                    <button
                      onClick={() => handleDelete(t.id, t.name)}
                      disabled={busy || signing}
                      className="ml-auto text-xs text-red-500 hover:underline disabled:opacity-40"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="min-w-0 lg:sticky lg:top-4">
            <div className="text-xs font-semibold mb-2">Preview</div>
            <div className="rounded-md border border-border overflow-hidden">
              {preview ? (
                <>
                  <div className="text-xs text-muted-foreground border-b border-border p-3 bg-muted/30">
                    Subject:{" "}
                    <span className="font-semibold text-foreground">
                      {preview.subject || "(none)"}
                    </span>
                  </div>
                  <iframe
                    title="Template preview"
                    srcDoc={previewHtml}
                    className="w-full h-[560px] bg-white block"
                  />
                </>
              ) : (
                <div className="p-10 text-center text-sm text-muted-foreground">
                  Click a template to preview it.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
