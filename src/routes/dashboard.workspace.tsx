import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAccount } from "wagmi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Users, FolderKanban, UserPlus, Hammer, Plus, Trash2 } from "lucide-react";
import {
  createOrganisation, createWorkspaceRow, deleteWorkspaceRow,
  listOrganisationsForOwner, listWorkspaceRows,
} from "@/lib/marketplace";

export const Route = createFileRoute("/dashboard/workspace")({
  head: () => ({
    meta: [
      { title: "Workspace — WORK CHAIN" },
      { name: "description", content: "Manage organisations, clients, projects, teams and builders." },
      { property: "og:title", content: "Workspace — WORK CHAIN" },
      { property: "og:description", content: "Manage organisations, clients, projects, teams and builders." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardWorkspace,
});

type Tab = "clients" | "projects" | "team" | "builders";
const TAB_TO_ENTITY: Record<Tab, "client_contacts" | "projects" | "team_members" | "builders"> = {
  clients: "client_contacts", projects: "projects", team: "team_members", builders: "builders",
};

const FIELDS: Record<Tab, { key: string; label: string; required?: boolean; type?: string }[]> = {
  projects: [
    { key: "name", label: "Name", required: true }, { key: "status", label: "Status" },
    { key: "budget_usdc", label: "Budget USDC", type: "number" }, { key: "deadline", label: "Deadline", type: "date" },
  ],
  clients: [
    { key: "name", label: "Name", required: true }, { key: "email", label: "Email", type: "email" },
    { key: "company", label: "Company" }, { key: "notes", label: "Notes" },
  ],
  team: [
    { key: "name", label: "Name", required: true }, { key: "email", label: "Email", type: "email" },
    { key: "role", label: "Role" },
  ],
  builders: [
    { key: "name", label: "Name", required: true }, { key: "address", label: "Wallet address" },
    { key: "skills", label: "Skills" },
  ],
};

function DashboardWorkspace() {
  const { address } = useAccount();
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

  if (!org) {
    return (
      <div>
        <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight flex items-center gap-2">
          <Building2 className="h-7 w-7" /> Create your organisation
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          An organisation groups your clients, projects, team and builders.
        </p>
        <form
          onSubmit={(e) => { e.preventDefault(); createOrg.mutate(); }}
          className="mt-8 space-y-4 rounded-2xl border border-border bg-card p-6"
        >
          <F label="Organisation name" required>
            <input required className="input" value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })} placeholder="Acme Web3 Studio" />
          </F>
          <F label="Website">
            <input className="input" value={orgForm.website} onChange={(e) => setOrgForm({ ...orgForm, website: e.target.value })} placeholder="https://acme.xyz" />
          </F>
          <F label="Description">
            <textarea rows={4} className="input" value={orgForm.description} onChange={(e) => setOrgForm({ ...orgForm, description: e.target.value })} />
          </F>
          <button disabled={createOrg.isPending || !orgForm.name}
            className="rounded-md bg-foreground text-background px-6 py-2.5 text-sm font-bold hover:opacity-90 transition disabled:opacity-50">
            {createOrg.isPending ? "Creating…" : "Create organisation"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="text-xs font-bold uppercase text-muted-foreground">Organisation</div>
          <h1 className="mt-1 font-display font-black text-3xl md:text-4xl tracking-tight">{org.name}</h1>
          {org.description && <p className="mt-2 text-sm text-muted-foreground max-w-2xl">{org.description}</p>}
        </div>
      </div>

      <div className="mt-8 flex gap-2 border-b border-border overflow-x-auto">
        <TabBtn active={tab === "projects"} onClick={() => setTab("projects")} icon={<FolderKanban className="h-4 w-4" />}>Projects</TabBtn>
        <TabBtn active={tab === "clients"} onClick={() => setTab("clients")} icon={<Users className="h-4 w-4" />}>Clients</TabBtn>
        <TabBtn active={tab === "team"} onClick={() => setTab("team")} icon={<UserPlus className="h-4 w-4" />}>Team</TabBtn>
        <TabBtn active={tab === "builders"} onClick={() => setTab("builders")} icon={<Hammer className="h-4 w-4" />}>Builders</TabBtn>
      </div>

      <EntityPanel orgId={org.id} tab={tab} />
    </div>
  );
}

function EntityPanel({ orgId, tab }: { orgId: string; tab: Tab }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const { data: rows = [] } = useQuery({
    queryKey: ["workspace", tab, orgId],
    queryFn: () => listWorkspaceRows(TAB_TO_ENTITY[tab], orgId),
  });

  const create = useMutation({
    mutationFn: () => createWorkspaceRow(TAB_TO_ENTITY[tab], { organisation_id: orgId, ...form }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workspace", tab, orgId] }); setOpen(false); setForm({}); },
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteWorkspaceRow(TAB_TO_ENTITY[tab], id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["workspace", tab, orgId] }),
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
            <F key={f.key} label={f.label} required={f.required}>
              <input required={f.required} type={f.type ?? "text"}
                value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} className="input" />
            </F>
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
        {rows.length === 0 && <div className="p-8 text-center text-sm text-muted-foreground">No {tab} yet.</div>}
        {rows.map((r: Record<string, unknown>) => (
          <div key={r.id as string} className="flex items-start justify-between gap-4 p-4">
            <div className="min-w-0 flex-1">
              <div className="font-semibold">{r.name as string}</div>
              <div className="mt-1 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                {FIELDS[tab].filter((f) => f.key !== "name").map((f) => (
                  r[f.key] ? <span key={f.key}><span className="font-semibold">{f.label}:</span> {String(r[f.key])}</span> : null
                ))}
              </div>
            </div>
            <button onClick={() => del.mutate(r.id as string)} aria-label="Delete"
              className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-destructive transition">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function TabBtn({ active, onClick, icon, children }: { active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold border-b-2 -mb-px transition whitespace-nowrap ${
        active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
      }`}>
      {icon}{children}
    </button>
  );
}

function F({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="text-xs font-semibold mb-1">{label}{required && <span className="text-destructive"> *</span>}</div>
      {children}
    </label>
  );
}
