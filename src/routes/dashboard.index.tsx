import { TrustedErrandBoard } from "@/components/trusted-errand-board";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import {
  Briefcase, FileText, Trophy, Crown, ArrowRight, TrendingUp,
  Building2, CheckCircle2, BadgeCheck, ChevronDown, Layers, Sparkles, Filter
} from "lucide-react";
import {
  listJobsForClient, listProposalsForFreelancer, getProfile, shortAddress
} from "@/lib/marketplace";
import { getReputation } from "@/lib/chainhub";
import { getPreferredWnsLabel, fullName } from "@/lib/wns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/dashboard/")({
  head: () => ({
    meta: [
      { title: "Dashboard — WORK CHAIN" },
      { name: "description", content: "Your WorkChain dashboard: overview, earnings, projects, and top hiring organizations." },
      { property: "og:image", content: "https://workchain.website/workchain-logo.png" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardOverview,
});

function DashboardOverview() {
  const { address } = useAccount();
  const [timeFilter, setTimeFilter] = useState("This Month");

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

  const { data: topOrgs = [] } = useQuery({
    queryKey: ["top-organizations"],
    queryFn: async () => {
      try {
        const { data: jobsData } = await supabase
          .from("jobs")
          .select("client_address, title")
          .eq("status", "open");
        
        if (!jobsData || jobsData.length === 0) return [];

        const clientCounts: Record<string, number> = {};
        jobsData.forEach((j) => {
          if (j.client_address) {
            const addr = j.client_address.toLowerCase();
            clientCounts[addr] = (clientCounts[addr] || 0) + 1;
          }
        });

        const addresses = Object.keys(clientCounts);
        if (addresses.length === 0) return [];

        const { data: profilesData } = await supabase
          .from("profiles")
          .select("address, display_name, wns_domain, avatar_url, is_premium")
          .in("address", addresses);

        return (profilesData ?? []).map((p: any) => ({
          address: p.address,
          name: p.wns_domain || p.display_name || shortAddress(p.address),
          verified: Boolean(p.is_premium),
          jobs: clientCounts[p.address.toLowerCase()] || 1,
        }));
      } catch {
        return [];
      }
    },
  });

  const wnsLabel = getPreferredWnsLabel();
  const displayName = wnsLabel ? fullName(wnsLabel) : profile?.display_name || (address ? shortAddress(address) : "User");
  const firstName = displayName.split(".")[0].split(" ")[0];

  const escrow = Number(profile?.escrow_balance_usdc ?? 0);
  const totalEarnings = escrow;
  const activeCount = jobs.filter(j => j.status === 'open').length;

  return (
    <div className="space-y-6">
      {/* Mockup Header Greeting */}
      <div>
        <h1 className="font-display font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight text-foreground">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground flex items-center gap-1.5 font-medium">
          Welcome back, {firstName}! 👋
        </p>
      </div>

      {/* Mockup Overview Analytics Card with Sparkline Chart */}
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-base text-foreground">Overview</h2>
          <div className="relative">
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="appearance-none rounded-xl border border-border bg-background px-3 py-1.5 pr-8 text-xs font-semibold text-foreground focus:outline-none"
            >
              <option value="This Month">This Month</option>
              <option value="This Year">This Year</option>
              <option value="All Time">All Time</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>
        </div>

        {/* SVG Sparkline Graph */}
        <div className="h-24 w-full relative">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 400 80" preserveAspectRatio="none">
            <defs>
              <linearGradient id="greyGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#64748B" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#64748B" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <path
              d="M0,50 Q40,35 80,45 T160,30 T240,40 T320,20 T400,10 L400,80 L0,80 Z"
              fill="url(#greyGradient)"
            />
            <path
              d="M0,50 Q40,35 80,45 T160,30 T240,40 T320,20 T400,10"
              fill="none"
              stroke="#64748B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
          <div>
            <div className="text-xs font-semibold text-muted-foreground">Total Escrow & Earnings</div>
            <div className="mt-1 text-2xl sm:text-3xl font-black font-display tracking-tight text-foreground">
              ${totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-muted-foreground">Active Projects</div>
            <div className="mt-1 text-2xl sm:text-3xl font-black font-display tracking-tight text-foreground">
              {activeCount}
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Recent Projects & Top Organizations */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Projects Card */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-foreground">Recent Projects</h2>
            <Link to="/dashboard/jobs" className="text-xs font-bold text-primary hover:underline flex items-center gap-1">
              View all projects →
            </Link>
          </div>

          <div className="space-y-3">
            {jobs.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No active projects found for this account.
              </div>
            ) : (
              jobs.slice(0, 4).map((j) => (
                <div key={j.id} className="flex items-center justify-between p-3 rounded-2xl border border-border hover:bg-muted/40 transition">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold text-sm text-foreground truncate">{j.title}</h4>
                    <p className="text-xs text-muted-foreground">Budget: ${Number(j.budget_usdc).toLocaleString()} USDC</p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 capitalize shrink-0">
                    {j.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top Organizations Card */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-foreground">Top Hiring Organizations</h2>
            <Link to="/jobs" className="text-xs font-bold text-primary hover:underline">
              Browse Jobs →
            </Link>
          </div>

          <div className="space-y-3">
            {topOrgs.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No open hiring organizations found right now.
              </div>
            ) : (
              topOrgs.map((org) => (
                <div key={org.name} className="flex items-center justify-between p-3 rounded-2xl border border-border hover:bg-muted/40 transition">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                      {org.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1 font-bold text-sm text-foreground">
                        <span>{org.name}</span>
                        {org.verified && <BadgeCheck className="h-4 w-4 text-blue-500 shrink-0" />}
                      </div>
                      <div className="text-xs text-muted-foreground">{org.jobs} Open Jobs</div>
                    </div>
                  </div>
                  <Link
                    to="/jobs"
                    className="rounded-xl border border-border px-3 py-1.5 text-xs font-bold hover:bg-muted transition"
                  >
                    View
                  </Link>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProjectRow({
  icon,
  title,
  client,
  status,
  statusClass,
}: {
  icon: string;
  title: string;
  client: string;
  status: string;
  statusClass: string;
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-2xl border border-border hover:bg-muted/40 transition">
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <h4 className="font-bold text-sm text-foreground truncate">{title}</h4>
          <p className="text-xs text-muted-foreground truncate">{client}</p>
        </div>
      </div>
      <span className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${statusClass}`}>
        {status}
      </span>
    </div>
  );
}
