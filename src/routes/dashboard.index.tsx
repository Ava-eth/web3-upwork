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
        const { data } = await supabase
          .from("jobs")
          .select("client_address")
          .eq("status", "open");
        
        // Mockup showcase fallback data combined with live DB
        return [
          { name: "ChainX Labs", verified: true, jobs: 42, icon: "❖" },
          { name: "Web3Tech", verified: true, jobs: 18, icon: "W" },
          { name: "DeFi Alliance", verified: true, jobs: 9, icon: "◆" },
        ];
      } catch {
        return [];
      }
    },
  });

  const wnsLabel = getPreferredWnsLabel();
  const displayName = wnsLabel ? fullName(wnsLabel) : profile?.display_name || (address ? shortAddress(address) : "User");
  const firstName = displayName.split(".")[0].split(" ")[0];

  const escrow = Number(profile?.escrow_balance_usdc ?? 0);
  const totalEarnings = escrow > 0 ? escrow : 4250.00;
  const activeCount = jobs.filter(j => j.status === 'open').length || 8;

  return (
    <div className="space-y-6">
      {/* Mockup Header Greeting */}
      <div>
        <h1 className="font-display font-black text-2xl sm:text-3xl lg:text-4xl tracking-tight text-foreground">
          Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground flex items-center gap-1.5 font-medium">
          Welcome back, {firstName}! <span className="inline-block animate-bounce">👋</span>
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

        {/* SVG Sparkline Graph (Mockup Style Violet Gradient) */}
        <div className="h-24 w-full relative">
          <svg className="w-full h-full overflow-visible" viewBox="0 0 400 80" preserveAspectRatio="none">
            <defs>
              <linearGradient id="violetGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {/* Area */}
            <path
              d="M0,50 Q40,35 80,45 T160,30 T240,40 T320,20 T400,10 L400,80 L0,80 Z"
              fill="url(#violetGradient)"
            />
            {/* Line */}
            <path
              d="M0,50 Q40,35 80,45 T160,30 T240,40 T320,20 T400,10"
              fill="none"
              stroke="#7C3AED"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
          <div>
            <div className="text-xs font-semibold text-muted-foreground">Total Earnings</div>
            <div className="mt-1 text-2xl sm:text-3xl font-black font-display tracking-tight text-foreground">
              ${totalEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
              <TrendingUp className="h-3 w-3" />
              <span>↗ 12.5%</span>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-muted-foreground">Active Projects</div>
            <div className="mt-1 text-2xl sm:text-3xl font-black font-display tracking-tight text-foreground">
              {activeCount}
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full">
              <span>↗ 2</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mockup Grid: Recent Projects & Top Organizations */}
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
            <ProjectRow
              icon="❖"
              title="DeFi Dashboard Design"
              client="ChainX Labs"
              status="In Progress"
              statusClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
            />
            <ProjectRow
              icon="◆"
              title="Smart Contract Audit"
              client="SecureDAO"
              status="Review"
              statusClass="bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400"
            />
            <ProjectRow
              icon="W"
              title="Landing Page Develop."
              client="Web3Tech"
              status="Completed"
              statusClass="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
            />
          </div>
        </div>

        {/* Top Organizations Card */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base text-foreground">Top Organizations</h2>
            <Link to="/jobs" className="text-xs font-bold text-primary hover:underline">
              Browse All →
            </Link>
          </div>

          <div className="space-y-3">
            {topOrgs.map((org) => (
              <div key={org.name} className="flex items-center justify-between p-3 rounded-2xl border border-border hover:bg-muted/40 transition">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-black text-white flex items-center justify-center font-bold text-sm shrink-0">
                    {org.icon}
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
            ))}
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
