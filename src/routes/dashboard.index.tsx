import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { Briefcase, FileText, Trophy, Crown, ArrowRight, RefreshCw, Check } from "lucide-react";
import {
  listJobsForClient, listProposalsForFreelancer, getProfile,
} from "@/lib/marketplace";
import { getReputation } from "@/lib/chainhub";
import { recalculateReputation } from "@/lib/reputation";
import { ReputationBadge } from "@/components/reputation-badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/")({
  head: () => ({
    meta: [
      { title: "Dashboard — WORK CHAIN" },
      { name: "description", content: "Your WorkChain dashboard: jobs, proposals, reputation and wallet." },
      { property: "og:title", content: "Dashboard — WORK CHAIN" },
      { property: "og:description", content: "Your WorkChain dashboard: jobs, proposals, reputation and wallet." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardOverview,
});

function DashboardOverview() {
  const { address } = useAccount();

  const { data: jobs = [] } = useQuery({
    queryKey: ["client-jobs", address],
    queryFn: () => listJobsForClient(address!),
    enabled: !!address,
  });
  const { data: proposals = [] } = useQuery({
    queryKey: ["freelancer-proposals", address],
    queryFn: () => listProposalsForFreelancer(address!),
    enabled: !!address,
  });
  const { data: rep } = useQuery({
    queryKey: ["reputation", address],
    queryFn: () => getReputation(address!),
    enabled: !!address,
  });
  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });

  const escrow = Number(profile?.escrow_balance_usdc ?? 0);

  return (
    <div>
      <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Overview</h1>
      <p className="mt-1 text-sm text-muted-foreground">Everything about your WORK CHAIN account, one page.</p>

      <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard icon={<Briefcase className="h-4 w-4" />} label="Jobs posted" value={jobs.length} to="/dashboard/jobs" />
        <StatCard icon={<FileText className="h-4 w-4" />} label="Proposals sent" value={proposals.length} to="/dashboard/proposals" />
        <StatCard icon={<Trophy className="h-4 w-4" />} label="ChainHub XP" value={rep?.xp ?? 0} to="/dashboard/chainhub" />
        <StatCard
          icon={<Crown className="h-4 w-4" />}
          label="Reputation"
          value={
            <div className="flex items-center gap-2">
              <ReputationBadge tier={(profile?.badge_tier ?? "none") as import("@/lib/reputation").BadgeTier} score={profile?.reputation_score} showScore size="sm" />
            </div>
          }
          to="/dashboard/reputation"
        />
        <StatCard icon={<Crown className="h-4 w-4" />} label="Escrow balance" value={`$${escrow.toLocaleString()}`} to="/dashboard/staking" />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <RecalculateButton address={address} />
      </div>

      <GettingStarted
        hasProfile={!!profile?.display_name?.trim()}
        hasSkills={(profile?.skills?.length ?? 0) > 0}
        hasActivity={jobs.length > 0 || proposals.length > 0}
        isPremium={!!profile?.is_premium}
      />


      <div className="mt-10 grid md:grid-cols-2 gap-6">
        <Panel title="Recent proposals" href="/dashboard/proposals">
          {proposals.slice(0, 4).map((p) => (
            <Link key={p.id} to="/jobs/$jobId" params={{ jobId: p.job_id }}
              className="block rounded-md border border-border p-3 hover:border-primary/60 transition">
              <div className="flex justify-between gap-3">
                <div className="text-sm text-muted-foreground line-clamp-1">{p.message}</div>
                <div className="text-sm font-bold shrink-0">${Number(p.bid_usdc).toLocaleString()}</div>
              </div>
            </Link>
          ))}
          {proposals.length === 0 && <Empty>No proposals yet.</Empty>}
        </Panel>

        <Panel title="Recent jobs" href="/dashboard/jobs">
          {jobs.slice(0, 4).map((j) => (
            <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }}
              className="block rounded-md border border-border p-3 hover:border-primary/60 transition">
              <div className="flex justify-between gap-3">
                <div className="text-sm font-semibold line-clamp-1">{j.title}</div>
                <div className="text-xs uppercase text-muted-foreground">{j.status}</div>
              </div>
            </Link>
          ))}
          {jobs.length === 0 && <Empty>You haven't posted any jobs yet.</Empty>}
        </Panel>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, to }: { icon: React.ReactNode; label: string; value: React.ReactNode; to: string }) {
  return (
    <Link to={to} className="group rounded-xl border border-border bg-card p-4 hover:border-primary/60 transition">
      <div className="flex items-center gap-2 text-xs uppercase font-bold text-muted-foreground">{icon}{label}</div>
      <div className="mt-2 text-2xl font-black tracking-tight">{value}</div>
    </Link>
  );
}

function Panel({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-bold">{title}</h2>
        <Link to={href} className="text-xs font-semibold text-primary inline-flex items-center gap-1 hover:underline">
          View all <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-sm text-muted-foreground py-6 text-center">{children}</div>;
}

function RecalculateButton({ address }: { address?: string }) {
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();

  async function handleRecalc() {
    if (!address) return;
    setBusy(true);
    try {
      await recalculateReputation(address);
      queryClient.invalidateQueries({ queryKey: ["profile", address] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={handleRecalc}
      disabled={busy || !address}
      className="inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
    >
      <RefreshCw className={cn("h-3.5 w-3.5", busy && "animate-spin")} />
      {busy ? "Recalculating..." : "Recalculate reputation"}
    </button>
  );
}

function GettingStarted({
  hasProfile, hasSkills, hasActivity, isPremium,
}: {
  hasProfile: boolean;
  hasSkills: boolean;
  hasActivity: boolean;
  isPremium: boolean;
}) {
  const steps = [
    { done: true, label: "Wallet connected", desc: "Your wallet is your WORK CHAIN identity.", to: "/dashboard/profile" },
    { done: hasProfile, label: "Set a username", desc: "Replaces your address everywhere across the product.", to: "/dashboard/profile" },
    { done: hasSkills, label: "Add skills & a headline", desc: "Profiles with skills surface in talent search.", to: "/dashboard/profile" },
    { done: hasActivity, label: "Post a job or send a proposal", desc: "Your first contract opens an escrow room.", to: "/jobs" },
    { done: isPremium, label: "Fund your in-app wallet", desc: "Buy WORK to cover application bonds and gas.", to: "/dashboard/wallet" },
  ];
  const complete = steps.filter((s) => s.done).length;
  if (complete === steps.length) return null;

  return (
    <div className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-black text-xl tracking-tight">Get set up</h2>
          <p className="text-sm text-muted-foreground">{complete} of {steps.length} complete</p>
        </div>
        <div className="hidden sm:block w-40 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-foreground transition-all" style={{ width: `${(complete / steps.length) * 100}%` }} />
        </div>
      </div>
      <div className="mt-5 grid sm:grid-cols-2 gap-2">
        {steps.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className={cn(
              "flex items-start gap-3 rounded-xl border border-border p-3 transition hover:-translate-y-px hover:shadow-sm",
              s.done && "opacity-60",
            )}
          >
            <span className={cn(
              "mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border",
              s.done && "bg-foreground text-background border-foreground",
            )}>
              {s.done && <Check className="h-3 w-3" />}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-sm font-semibold", s.done && "line-through")}>{s.label}</span>
              <span className="block text-xs text-muted-foreground">{s.desc}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
