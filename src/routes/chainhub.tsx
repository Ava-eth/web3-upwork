import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Rocket, Trophy, Users, BadgeCheck, Plus, Building2, ClipboardCheck,
  Target, ArrowRight, Clock, CheckCircle2, XCircle, Lock,
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { useChainhubRole } from "@/hooks/use-chainhub-role";
import {
  listCampaigns, listCampaignsForOwner, listSubmissionsForCampaigns,
  listSubmissions, getReputation, CATEGORY_LABEL, type Campaign,
} from "@/lib/chainhub";

export const Route = createFileRoute("/chainhub")({
  head: () => ({
    meta: [
      { title: "ChainHub — Quests by Organisations, Built by Freelancers | WORK CHAIN" },
      { name: "description", content: "Organisations publish quests, bounties and community missions. Freelancers contribute proof of work and earn USDC, tokens, NFTs, XP and reputation." },
      { property: "og:title", content: "ChainHub — Community Growth Platform" },
      { property: "og:description", content: "Organisations create quests. Freelancers contribute and earn." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://app.workchain.website/chainhub" },
    ],
    links: [{ rel: "canonical", href: "https://app.workchain.website/chainhub" }],
  }),
  component: ChainHubPage,
});

function ChainHubPage() {
  const { role, isLoading } = useChainhubRole();

  if (isLoading) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16 space-y-4">
          <div className="h-10 w-72 rounded bg-muted animate-pulse" />
          <div className="h-40 rounded-xl bg-muted/50 animate-pulse" />
        </div>
      </ResponsiveLayout>
    );
  }

  if (role === "organisation") return <OrganisationConsole />;
  if (role === "contributor") return <ContributorBoard />;
  return <GuestLanding />;
}

/* ---------------------------------- Guest --------------------------------- */

function GuestLanding() {
  const { data: campaigns = [] } = useQuery({
    queryKey: ["chainhub", "campaigns", "active"],
    queryFn: () => listCampaigns({ status: "active" }),
  });

  return (
    <ResponsiveLayout>
      <section className="border-b border-border bg-gradient-to-b from-primary/5 to-transparent">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 md:py-20">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            <BadgeCheck className="h-4 w-4" /> ChainHub · Community Layer
          </div>
          <h1 className="font-display font-black text-4xl md:text-6xl leading-tight max-w-3xl">
            Organisations create quests. Freelancers contribute.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
            Two sides, one hub. Organisations publish bounties, quests and missions with clear rewards.
            Freelancers submit proof of work and build wallet-native reputation.
          </p>
          <div className="mt-8"><UserConnectButton /></div>

          <div className="mt-12 grid gap-4 md:grid-cols-2 max-w-4xl">
            <RoleCard
              icon={Building2}
              tag="Organisations"
              title="Publish & review"
              points={["Launch quests, bounties, hackathons", "Define tasks and reward types", "Review and approve submissions"]}
            />
            <RoleCard
              icon={Target}
              tag="Freelancers"
              title="Contribute & earn"
              points={["Browse open quests", "Submit proof of work", "Earn USDC, XP, badges, reputation"]}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <h2 className="font-display font-black text-2xl md:text-3xl mb-6">Live quests</h2>
        <CampaignGrid campaigns={campaigns} emptyText="No live quests right now." />
      </section>
    </ResponsiveLayout>
  );
}

function RoleCard({ icon: Icon, tag, title, points }: { icon: typeof Building2; tag: string; title: string; points: string[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
        <Icon className="h-4 w-4" /> {tag}
      </div>
      <h3 className="mt-2 font-display font-black text-xl">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />{p}</li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------ Organisation ------------------------------ */

function OrganisationConsole() {
  const { address, org } = useChainhubRole();

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["chainhub", "owner-campaigns", address?.toLowerCase()],
    queryFn: () => listCampaignsForOwner(address!),
    enabled: !!address,
  });

  const campaignIds = campaigns.map((c) => c.id);
  const { data: submissions = [] } = useQuery({
    queryKey: ["chainhub", "owner-submissions", campaignIds.join(",")],
    queryFn: () => listSubmissionsForCampaigns(campaignIds),
    enabled: campaignIds.length > 0,
  });

  const pending = submissions.filter((s) => s.status === "pending");
  const approved = submissions.filter((s) => s.status === "approved");
  const pool = campaigns.reduce((sum, c) => sum + Number(c.reward_pool_usdc ?? 0), 0);

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
              <Building2 className="h-4 w-4" /> Organisation console
            </div>
            <h1 className="mt-2 font-display font-black text-3xl md:text-4xl">{org?.name ?? "Your organisation"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Publish quests and review contributor submissions. Organisations don't submit work.
            </p>
          </div>
          <Link to="/chainhub/create" className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-foreground text-background font-semibold hover:opacity-90 transition">
            <Plus className="h-4 w-4" /> New quest
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Metric label="Quests published" value={String(campaigns.length)} icon={Rocket} />
          <Metric label="Pending review" value={String(pending.length)} icon={Clock} highlight={pending.length > 0} />
          <Metric label="Approved work" value={String(approved.length)} icon={CheckCircle2} />
          <Metric label="Total reward pool" value={`$${pool.toLocaleString()}`} icon={Trophy} />
        </div>

        <section className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-black text-2xl">Review queue</h2>
            <span className="text-sm text-muted-foreground">{pending.length} awaiting decision</span>
          </div>
          {pending.length === 0 ? (
            <EmptyPanel icon={ClipboardCheck} text="Nothing to review right now. New submissions land here." />
          ) : (
            <div className="space-y-3">
              {pending.slice(0, 8).map((s) => {
                const campaign = campaigns.find((c) => c.id === s.campaign_id);
                return (
                  <Link
                    key={s.id}
                    to="/chainhub/$campaignId"
                    params={{ campaignId: s.campaign_id }}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 hover:border-primary transition"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{campaign?.title ?? "Quest"}</div>
                      <div className="text-xs text-muted-foreground font-mono truncate">{s.submitter_address}</div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary shrink-0">
                      Review <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-12">
          <h2 className="font-display font-black text-2xl mb-4">Your quests</h2>
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-44 rounded-lg bg-muted/40 animate-pulse" />)}
            </div>
          ) : (
            <CampaignGrid campaigns={campaigns} emptyText="You haven't published a quest yet." />
          )}
        </section>
      </div>
    </ResponsiveLayout>
  );
}

/* ------------------------------- Contributor ------------------------------ */

function ContributorBoard() {
  const { address, needsOrganisation } = useChainhubRole();

  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["chainhub", "campaigns", "active"],
    queryFn: () => listCampaigns({ status: "active" }),
  });
  const { data: mySubs = [] } = useQuery({
    queryKey: ["chainhub", "my-submissions", address?.toLowerCase()],
    queryFn: () => listSubmissions({ submitter_address: address! }),
    enabled: !!address,
  });
  const { data: reputation } = useQuery({
    queryKey: ["chainhub", "reputation", address?.toLowerCase()],
    queryFn: () => getReputation(address!),
    enabled: !!address,
  });

  const pending = mySubs.filter((s) => s.status === "pending").length;
  const approved = mySubs.filter((s) => s.status === "approved").length;

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
          <Target className="h-4 w-4" /> Contributor board
        </div>
        <h1 className="mt-2 font-display font-black text-3xl md:text-4xl">Quests open to you</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a quest published by an organisation, submit your proof of work, and earn on approval.
        </p>

        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Metric label="Submissions" value={String(mySubs.length)} icon={ClipboardCheck} />
          <Metric label="Awaiting review" value={String(pending)} icon={Clock} highlight={pending > 0} />
          <Metric label="Approved" value={String(approved)} icon={CheckCircle2} />
          <Metric label="XP earned" value={String(reputation?.xp ?? 0)} icon={Trophy} />
        </div>

        {needsOrganisation ? (
          <div className="mt-8 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary">
              <Lock className="h-4 w-4" /> Want to publish quests?
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Only organisations can create quests. Set up your organisation in the workspace to unlock the publishing console.
            </p>
            <Link to="/dashboard/workspace" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
              Create an organisation <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        <section className="mt-10">
          <div className="flex items-end justify-between mb-4">
            <h2 className="font-display font-black text-2xl">Live quests</h2>
            <span className="text-sm text-muted-foreground">{campaigns.length} open</span>
          </div>
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-44 rounded-lg bg-muted/40 animate-pulse" />)}
            </div>
          ) : (
            <CampaignGrid campaigns={campaigns} emptyText="No open quests yet. Check back soon." />
          )}
        </section>

        <section className="mt-12">
          <h2 className="font-display font-black text-2xl mb-4">My submissions</h2>
          {mySubs.length === 0 ? (
            <EmptyPanel icon={Users} text="You haven't contributed yet — open a quest and submit your work." />
          ) : (
            <div className="space-y-3">
              {mySubs.slice(0, 10).map((s) => (
                <Link
                  key={s.id}
                  to="/chainhub/$campaignId"
                  params={{ campaignId: s.campaign_id }}
                  className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4 hover:border-primary transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{s.proof_url || s.proof_text || "Submission"}</div>
                    <div className="text-xs text-muted-foreground">{new Date(s.created_at).toLocaleDateString()}</div>
                  </div>
                  <StatusPill status={s.status} />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </ResponsiveLayout>
  );
}

/* --------------------------------- Shared --------------------------------- */

function CampaignGrid({ campaigns, emptyText }: { campaigns: Campaign[]; emptyText: string }) {
  if (campaigns.length === 0) return <EmptyPanel icon={Rocket} text={emptyText} />;
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {campaigns.map((c) => (
        <Link
          key={c.id}
          to="/chainhub/$campaignId"
          params={{ campaignId: c.id }}
          className="group rounded-lg border border-border bg-card p-5 hover:border-primary transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">{CATEGORY_LABEL[c.category]}</span>
            <span className="text-xs text-muted-foreground">{c.submission_count} subs</span>
          </div>
          <h3 className="mt-2 font-display font-bold text-lg group-hover:text-primary transition">{c.title}</h3>
          <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{c.description}</p>
          <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-sm">
            <span className="font-semibold">${Number(c.reward_pool_usdc).toLocaleString()} pool</span>
            <span className="text-muted-foreground">{c.participant_count} joined</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

function Metric({ label, value, icon: Icon, highlight }: { label: string; value: string; icon: typeof Trophy; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
      <Icon className={`h-4 w-4 ${highlight ? "text-primary" : "text-muted-foreground"}`} />
      <div className="mt-2 font-display font-black text-2xl">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function EmptyPanel({ icon: Icon, text }: { icon: typeof Rocket; text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border p-10 text-center">
      <Icon className="h-7 w-7 mx-auto text-muted-foreground" />
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, { cls: string; icon: typeof Clock }> = {
    pending: { cls: "bg-muted text-muted-foreground", icon: Clock },
    approved: { cls: "bg-success/10 text-success", icon: CheckCircle2 },
    rejected: { cls: "bg-destructive/10 text-destructive", icon: XCircle },
  };
  const { cls, icon: Icon } = map[status] ?? map.pending;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shrink-0 ${cls}`}>
      <Icon className="h-3.5 w-3.5" /> {status}
    </span>
  );
}
