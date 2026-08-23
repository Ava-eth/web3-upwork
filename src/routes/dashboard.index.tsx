import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import { Briefcase, FileText, Trophy, Crown, ArrowRight, RefreshCw, Check, CheckCircle } from "lucide-react";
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
  const activeJobs = jobs.filter(j => j.status === 'open').length;
  const acceptedProposals = proposals.filter(p => p.status === 'accepted').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight bg-gradient-to-r from-foreground to-foreground/60 bg-clip-text">
          Welcome back
        </h1>
        <p className="mt-2 text-muted-foreground">Here's what's happening with your account</p>
      </div>

      {/* Stats Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<Briefcase className="h-5 w-5" />} 
          label="Jobs posted" 
          value={jobs.length} 
          subtitle={`${activeJobs} active`}
          to="/dashboard/jobs"
          gradient="from-blue-500/10 to-cyan-500/10"
          iconColor="text-blue-500"
        />
        <StatCard 
          icon={<FileText className="h-5 w-5" />} 
          label="Proposals" 
          value={proposals.length} 
          subtitle={`${acceptedProposals} accepted`}
          to="/dashboard/proposals"
          gradient="from-purple-500/10 to-pink-500/10"
          iconColor="text-purple-500"
        />
        <StatCard 
          icon={<Trophy className="h-5 w-5" />} 
          label="ChainHub XP" 
          value={rep?.xp ?? 0} 
          subtitle="Experience points"
          to="/dashboard/chainhub"
          gradient="from-amber-500/10 to-orange-500/10"
          iconColor="text-amber-500"
        />
        <StatCard
          icon={<Crown className="h-5 w-5" />}
          label="Escrow balance"
          value={`$${escrow.toLocaleString()}`}
          subtitle="USDC"
          to="/dashboard/staking"
          gradient="from-green-500/10 to-emerald-500/10"
          iconColor="text-green-500"
        />
      </div>

      {/* Reputation Card */}
      <div className="rounded-xl border border-border bg-gradient-to-br from-card to-card/50 p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Your Reputation
            </h3>
            <div className="flex items-center gap-3">
              <ReputationBadge 
                tier={(profile?.badge_tier ?? "none") as import("@/lib/reputation").BadgeTier} 
                score={profile?.reputation_score} 
                showScore 
                size="lg" 
              />
              <div>
                <div className="text-2xl font-black">{profile?.reputation_score ?? 0}</div>
                <div className="text-xs text-muted-foreground">Reputation score</div>
              </div>
            </div>
          </div>
          <Link 
            to="/dashboard/reputation"
            className="px-4 py-2 rounded-lg border border-border hover:border-primary/50 text-sm font-semibold transition-all hover:shadow-sm"
          >
            View Details <ArrowRight className="h-3.5 w-3.5 inline ml-1" />
          </Link>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <RecalculateButton address={address} />
        </div>
      </div>

      {/* Getting Started */}
      <GettingStarted
        hasProfile={!!profile?.display_name?.trim()}
        hasSkills={(profile?.skills?.length ?? 0) > 0}
        hasActivity={jobs.length > 0 || proposals.length > 0}
        isPremium={!!profile?.is_premium}
      />

      {/* Activity Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Panel title="Recent proposals" href="/dashboard/proposals" icon={<FileText className="h-4 w-4" />}>
          {proposals.slice(0, 4).map((p) => (
            <Link key={p.id} to="/jobs/$jobId" params={{ jobId: p.job_id }}
              className="block rounded-lg border border-border p-4 hover:border-primary/50 hover:shadow-sm transition-all group">
              <div className="flex justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-muted-foreground line-clamp-2 group-hover:text-foreground transition">
                    {p.message}
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-black">${Number(p.bid_usdc).toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground uppercase">{p.status}</div>
                </div>
              </div>
            </Link>
          ))}
          {proposals.length === 0 && <Empty icon={<FileText className="h-8 w-8" />}>No proposals yet. Start bidding on jobs!</Empty>}
        </Panel>

        <Panel title="Recent jobs" href="/dashboard/jobs" icon={<Briefcase className="h-4 w-4" />}>
          {jobs.slice(0, 4).map((j) => (
            <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }}
              className="block rounded-lg border border-border p-4 hover:border-primary/50 hover:shadow-sm transition-all group">
              <div className="flex justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold line-clamp-1 group-hover:text-primary transition">
                    {j.title}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {new Date(j.created_at).toLocaleDateString()}
                  </div>
                </div>
                <span className={cn(
                  "px-2 py-1 rounded text-xs font-bold uppercase shrink-0",
                  j.status === 'open' && "bg-success/10 text-success",
                  j.status === 'in_progress' && "bg-blue-500/10 text-blue-500",
                  j.status === 'completed' && "bg-muted text-muted-foreground"
                )}>
                  {j.status}
                </span>
              </div>
            </Link>
          ))}
          {jobs.length === 0 && <Empty icon={<Briefcase className="h-8 w-8" />}>You haven't posted any jobs yet.</Empty>}
        </Panel>
      </div>
    </div>
  );
}

function StatCard({ 
  icon, 
  label, 
  value, 
  subtitle,
  to,
  gradient,
  iconColor
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: React.ReactNode; 
  subtitle?: string;
  to: string;
  gradient: string;
  iconColor: string;
}) {
  return (
    <Link to={to} className={`group rounded-xl border border-border bg-gradient-to-br ${gradient} p-5 hover:border-primary/50 hover:shadow-lg transition-all`}>
      <div className="flex items-start justify-between">
        <div className={`p-2.5 rounded-lg bg-background/80 ${iconColor}`}>
          {icon}
        </div>
      </div>
      <div className="mt-4">
        <div className="text-xs uppercase font-bold tracking-wide text-muted-foreground mb-1">
          {label}
        </div>
        <div className="text-2xl font-black tracking-tight">{value}</div>
        {subtitle && (
          <div className="text-xs text-muted-foreground mt-1">{subtitle}</div>
        )}
      </div>
    </Link>
  );
}

function Panel({ title, href, icon, children }: { title: string; href: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-bold text-lg flex items-center gap-2">
          {icon}
          {title}
        </h2>
        <Link to={href} className="text-sm font-semibold text-primary inline-flex items-center gap-1 hover:gap-2 transition-all">
          View all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Empty({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="text-center py-12 text-muted-foreground">
      {icon && (
        <div className="mx-auto w-max p-4 rounded-full bg-muted/50 mb-3">
          {icon}
        </div>
      )}
      <div className="text-sm">{children}</div>
    </div>
  );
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
    <div className="rounded-xl border border-border bg-gradient-to-br from-primary/5 to-primary/10 p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display font-black text-xl tracking-tight flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-primary" />
            Get set up
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Complete these steps to unlock the full platform experience
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-2xl font-black">{complete}/{steps.length}</div>
            <div className="text-xs text-muted-foreground">Complete</div>
          </div>
          <div className="w-24 h-24 relative">
            <svg className="transform -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-muted/20"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeDasharray={`${(complete / steps.length) * 251.2} 251.2`}
                className="text-primary transition-all duration-500"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-black">{Math.round((complete / steps.length) * 100)}%</span>
            </div>
          </div>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {steps.map((s, idx) => (
          <Link
            key={s.label}
            to={s.to}
            className={cn(
              "flex items-start gap-3 rounded-lg border border-border bg-background/80 backdrop-blur-sm p-4 transition-all hover:shadow-md hover:-translate-y-0.5",
              s.done && "opacity-75"
            )}
          >
            <span className={cn(
              "mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 font-semibold text-xs transition-all",
              s.done 
                ? "bg-primary text-primary-foreground border-primary" 
                : "border-border bg-background text-muted-foreground"
            )}>
              {s.done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className={cn(
                "text-sm font-semibold mb-1",
                s.done && "line-through text-muted-foreground"
              )}>
                {s.label}
              </div>
              <div className="text-xs text-muted-foreground">
                {s.desc}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
