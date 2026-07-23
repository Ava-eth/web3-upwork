import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAccount } from "wagmi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Users, FolderKanban, UserPlus, Hammer, Plus, Trash2 } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import {
  createOrganisation,
  createWorkspaceRow,
  deleteWorkspaceRow,
  listOrganisationsForOwner,
  listWorkspaceRows,
} from "@/lib/marketplace";

export const Route = createFileRoute("/workspace")({
  head: () => ({
    meta: [
      { title: "Client Workspace — WORK CHAIN" },
      { name: "description", content: "Manage your organisation, clients, projects, team and builders." },
    ],
  }),
  component: WorkspacePage,
});

type Tab = "clients" | "projects" | "team" | "builders";
const TAB_TO_ENTITY: Record<Tab, "client_contacts" | "projects" | "team_members" | "builders"> = {
  clients: "client_contacts",
  projects: "projects",
  team: "team_members",
  builders: "builders",
};

function WorkspacePage() {
  const { address, isConnected } = useAccount();
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("projects");
  const [orgForm, setOrgForm] = useState({ name: "", website: "", description: "" });

  const { data: orgs = [] } = useQuery({
    queryKey: ["organisations", address],
    queryFn: () => listOrganisationsForOwner(address!),
    enabled: !!address,
  });
  const org = orgs[0];

  const createOrg = useMutation({
    mutationFn: () => createOrganisation({ owner_address: address!, ...orgForm }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["organisations", address] }),
  });

  if (!isConnected || !address) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl px-4 sm:px-6 py-20 text-center">
          <h1 className="font-display font-black text-3xl">Connect your wallet</h1>
          <p className="mt-2 text-muted-foreground">Sign in to access your client workspace.</p>
          <div className="mt-6 flex justify-center"><UserConnectButton /></div>
        </div>
      </ResponsiveLayout>
    );
  }

  if (!org) {
    return (
      <ResponsiveLayout>
        <section className="mx-auto max-w-2xl px-4 sm:px-6 py-12">
          <h1 className="font-display font-black text-3xl tracking-tight flex items-center gap-2">
            <Building2 className="h-7 w-7" /> Create your organisation
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            An organisation groups your clients, projects, team and builders. You can only have one for now.
          </p>
          <form
            onSubmit={(e) => { e.preventDefault(); createOrg.mutate(); }}
            className="mt-8 space-y-4 rounded-2xl border border-border bg-card p-6"
          >
            <Field label="Organisation name" required>
              <input required value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                className="input" placeholder="Acme Web3 Studio" />
            </Field>
            <Field label="Website">
              <input value={orgForm.website} onChange={(e) => setOrgForm({ ...orgForm, website: e.target.value })}
                className="input" placeholder="https://acme.xyz" />
            </Field>
            <Field label="Description">
              <textarea value={orgForm.description} onChange={(e) => setOrgForm({ ...orgForm, description: e.target.value })}
                rows={4} className="input" placeholder="What does your organisation do?" />
            </Field>
            <button disabled={createOrg.isPending || !orgForm.name}
              className="rounded-md bg-foreground text-background px-6 py-2.5 text-sm font-bold hover:opacity-90 transition disabled:opacity-50">
              {createOrg.isPending ? "Creating…" : "Create organisation"}
            </button>
          </form>
        </section>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs font-bold uppercase text-muted-foreground">Organisation</div>
            <h1 className="mt-1 font-display font-black text-4xl tracking-tight">{org.name}</h1>
            {org.description && <p className="mt-2 text-sm text-muted-foreground max-w-2xl">{org.description}</p>}
          </div>
        </div>

        <div className="mt-8 flex gap-2 border-b border-border overflow-x-auto">
          <TabBtn active={tab === "projects"} onClick={() => setTab("projects")} icon={<FolderKanban className="h-4 w-4" />}>Projects</TabBtn>
          <TabBtn active={tab === "clients"} onClick={() => setTab("clients")} icon={<Users className="h-4 w-4" />}>Clients</TabBtn>
          <TabBtn active={tab === "team"} onClick={() => setTab("team")} icon={<UserPlus className="h-4 w-4" />}>Team</TabBtn>
          <TabBtn active={tab === "builders"} onClick={() => setTab("builders")} icon={<Hammer className="h-4 w-4" />}>Builders</TabBtn>
        </div>

        <WorkspaceEntityPanel orgId={org.id} tab={tab} />
      </section>
    </ResponsiveLayout>
  );
}

function TabBtn({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition ${active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
      {icon}{children}
    </button>
  );
}

function Field({ label, children, required }: { label: string; children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}{required && <span className="text-destructive"> *</span>}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

const FIELDS: Record<Tab, { key: string; label: string; required?: boolean; type?: string }[]> = {
  clients: [
    { key: "name", label: "Client name", required: true },
    { key: "company", label: "Company" },
    { key: "email", label: "Email", type: "email" },
    { key: "notes", label: "Notes" },
  ],
  projects: [
    { key: "name", label: "Project name", required: true },
    { key: "description", label: "Description" },
    { key: "status", label: "Status (active/paused/done)" },
    { key: "budget_usdc", label: "Budget USDC", type: "number" },
  ],
  team: [
    { key: "name", label: "Full name", required: true },
    { key: "email", label: "Email", type: "email" },
    { key: "wallet_address", label: "Wallet address" },
    { key: "role", label: "Role (member/admin)" },
  ],
  builders: [
    { key: "name", label: "Builder name", required: true },
    { key: "wallet_address", label: "Wallet address" },
    { key: "status", label: "Status (active/paused)" },
    { key: "notes", label: "Notes" },
  ],
};

function WorkspaceEntityPanel({ orgId, tab }: { orgId: string; tab: Tab }) {
  const entity = TAB_TO_ENTITY[tab];
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);

  const { data: rows = [] } = useQuery({
    queryKey: ["workspace", entity, orgId],
    queryFn: () => listWorkspaceRows(entity, orgId),
  });

  const create = useMutation({
    mutationFn: () => {
      const payload: Record<string, any> = { organisation_id: orgId };
      for (const f of FIELDS[tab]) {
        const v = form[f.key];
        if (v == null || v === "") continue;
        payload[f.key] = f.type === "number" ? Number(v) : v;
      }
      return createWorkspaceRow(entity, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["workspace", entity, orgId] });
      setForm({});
      setOpen(false);
    },
  });

  const del = useMutation({
    mutationFn: (id: string) => deleteWorkspaceRow(entity, id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workspace", entity, orgId] }),
  });

  return (
    <div className="mt-6">
      <div className="flex justify-between items-center mb-4">
        <div className="text-sm text-muted-foreground">{rows.length} {tab}</div>
        <button onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition">
          <Plus className="h-4 w-4" /> Add {tab.slice(0, -1)}
        </button>
      </div>

      {open && (
        <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }}
          className="mb-6 rounded-xl border border-border bg-card p-5 grid sm:grid-cols-2 gap-4">
          {FIELDS[tab].map((f) => (
            <Field key={f.key} label={f.label} required={f.required}>
              <input required={f.required} type={f.type ?? "text"}
                value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                className="input" />
            </Field>
          ))}
          <div className="sm:col-span-2 flex gap-2">
            <button disabled={create.isPending}
              className="rounded-md bg-foreground text-background px-6 py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-50">
              {create.isPending ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setOpen(false)}
              className="rounded-md border border-border px-6 py-2.5 text-sm font-bold hover:bg-muted">Cancel</button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {rows.length === 0 && (
          <div className="p-8 text-center text-sm text-muted-foreground">No {tab} yet.</div>
        )}
        {rows.map((r: any) => (
          <div key={r.id} className="flex items-start justify-between gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{r.name}</div>
              <div className="mt-1 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                {FIELDS[tab].filter((f) => f.key !== "name").map((f) => (
                  r[f.key] ? <span key={f.key}><span className="font-semibold">{f.label}:</span> {String(r[f.key])}</span> : null
                ))}
              </div>
            </div>
            <button onClick={() => del.mutate(r.id)} aria-label="Delete"
              className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-destructive transition">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
