import { recordReferral, getReferralStats, claimReferralRewards, stashReferralCode, getStashedReferralCode } from "@/lib/referrals";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useMemo, useEffect } from "react";
import { useAccount } from "wagmi";
import { toast } from "sonner";
import {
  Search, Trophy, Shield, CheckCircle2, Clock, ArrowRight,
  Target, Activity, Compass, Award, Coins, Flame, UserCheck, Lock, RefreshCw,
  LayoutGrid, List, ArrowUpRight, Zap, Globe, Briefcase, User, Users, Share2, Copy, Check, Gift
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import {
  listCampaigns, listTasks, listSubmissions, getReputation,
  type Campaign, type ChainhubTask, type Submission, type Reputation
} from "@/lib/chainhub";
import { shortAddress } from "@/lib/marketplace";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { WorkTokenIcon } from "@/components/work-token-icon";

export const Route = createFileRoute("/chainhub")({
  head: () => ({
    meta: [
      { title: "ChainHub Quests, Bounties & Leaderboard | WorkChain" },
      { name: "description", content: "Explore and complete on-chain Web3 quests on WorkChain L2. Earn native WORK tokens, reputation XP, unlock milestone badges, and climb the leaderboard." },
      { name: "keywords", content: "ChainHub, Web3 quests, crypto bounties, on-chain rewards, earn WORK tokens, WorkChain quests" },
      { property: "og:title", content: "ChainHub Quests, Bounties & Leaderboard | WorkChain" },
      { property: "og:description", content: "Complete on-chain quests, earn WORK tokens, and build your decentralized reputation." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://workchain.website/chainhub" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:title", content: "ChainHub Quests, Bounties & Leaderboard | WorkChain" },
      { name: "twitter:description", content: "Complete on-chain quests, earn WORK tokens, and build your decentralized reputation." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/chainhub" }],
  }),
  component: ChainHubQuestPage,
});

type MainTab = "my_quests" | "leaderboard" | "referrals";
type ViewMode = "list" | "grid";

function ChainHubQuestPage() {
  const { address } = useAccount();

  // Capture ?ref= (stash it until a wallet connects, then record server-side)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const refParam = new URLSearchParams(window.location.search).get("ref");
    if (refParam) stashReferralCode(refParam);
    const code = refParam || getStashedReferralCode();
    if (address && code) void recordReferral(address, code);
  }, [address]);
  const [activeTab, setActiveTab] = useState<MainTab>("my_quests");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [rewardFilter, setRewardFilter] = useState("all");

  // Fetch live campaigns (Real Supabase Data)
  const { data: campaigns = [], isLoading: loadingCampaigns } = useQuery({
    queryKey: ["chainhub", "campaigns", "all"],
    queryFn: () => listCampaigns(),
  });

  // Fetch all submissions for current user (Real Data)
  const { data: userSubmissions = [] } = useQuery({
    queryKey: ["chainhub", "my-submissions", address?.toLowerCase()],
    queryFn: () => listSubmissions({ submitter_address: address! }),
    enabled: !!address,
  });

  // Fetch user profile for WNS handle & pro status (Real Data)
  const { data: userProfile } = useQuery({
    queryKey: ["profile", address?.toLowerCase()],
    queryFn: async () => {
      if (!address) return null;
      const { data } = await supabase.from("profiles").select("*").eq("address", address.toLowerCase()).maybeSingle();
      return data;
    },
    enabled: !!address,
  });

  // Fetch reputation
  const { data: reputation } = useQuery({
    queryKey: ["chainhub", "reputation", address?.toLowerCase()],
    queryFn: () => getReputation(address!),
    enabled: !!address,
  });

  // Fetch all tasks for active campaigns to accurately compute progress per quest
  const { data: allTasks = [] } = useQuery({
    queryKey: ["chainhub", "all-tasks"],
    queryFn: async () => {
      if (campaigns.length === 0) return [];
      const tasksPromises = campaigns.map(c => listTasks(c.id));
      const res = await Promise.all(tasksPromises);
      return res.flat();
    },
    enabled: campaigns.length > 0,
  });

  // Fetch Leaderboard participants (Real Database Data)
  const { data: leaderboard = [], isLoading: loadingLeaderboard } = useQuery({
    queryKey: ["chainhub", "leaderboard"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chainhub_submissions")
        .select("submitter_address, status, awarded_amount")
        .eq("status", "approved");
      if (error) return [];
      
      // Aggregate approved submissions per address
      const map: Record<string, { address: string; approvedCount: number; workEarned: number; xp: number }> = {};
      (data || []).forEach(s => {
        const addr = s.submitter_address.toLowerCase();
        if (!map[addr]) {
          map[addr] = { address: addr, approvedCount: 0, workEarned: 0, xp: 0 };
        }
        map[addr].approvedCount += 1;
        map[addr].workEarned += Number(s.awarded_amount || 250);
        map[addr].xp += 250;
      });

      return Object.values(map).sort((a, b) => b.xp - a.xp);
    },
  });

  // Filter campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(c => {
      const matchesSearch =
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus =
        statusFilter === "all" ? true :
        statusFilter === "active" ? c.status === "active" :
        statusFilter === "ended" ? c.status === "ended" : true;

      const matchesReward =
        rewardFilter === "all" ? true :
        rewardFilter === "work" ? (c.reward_summary?.toLowerCase().includes("work") || c.reward_pool_usdc > 0) :
        rewardFilter === "nft" ? c.reward_summary?.toLowerCase().includes("nft") : true;

      return matchesSearch && matchesStatus && matchesReward;
    });
  }, [campaigns, searchQuery, statusFilter, rewardFilter]);

  // Real Database Metrics Calculation (100% Real)
  const completedSubmissions = userSubmissions.filter(s => s.status === "approved");
  const pendingSubmissions = userSubmissions.filter(s => s.status === "pending");

  const totalQuestsDone = useMemo(() => {
    const completedCampaignIds = new Set(completedSubmissions.map(s => s.campaign_id));
    return completedCampaignIds.size;
  }, [completedSubmissions]);

  const userXp = (reputation?.xp ?? 0) + (completedSubmissions.length * 250);
  const userLevel = Math.max(1, Math.floor(userXp / 500) + 1);
  const userHandle = userProfile?.wns_domain || (address ? shortAddress(address) : "UNCONNECTED");

  return (
    <ResponsiveLayout>
      <div className="min-h-screen bg-slate-50/50 dark:bg-[#0B0F17] text-foreground font-sans selection:bg-primary/20">
        
        {/* Simplified Header Navigation: ONLY 2 TABS (MY QUESTS & LEADERBOARD), NO LOGO/TEXT ON LEFT */}
        <div className="border-b border-slate-200 dark:border-border/60 bg-white/90 dark:bg-[#0F131C]/90 backdrop-blur sticky top-0 z-20 shadow-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between h-16 text-sm font-semibold">
            
            {/* MAIN CHAINHUB TABS */}
            <nav className="flex items-center gap-1 sm:gap-4 overflow-x-auto">
              <button
                onClick={() => setActiveTab("my_quests")}
                className={`px-3 sm:px-4 py-5 text-xs sm:text-sm font-black uppercase tracking-wider transition border-b-2 whitespace-nowrap ${
                  activeTab === "my_quests"
                    ? "border-primary text-primary font-bold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                MY QUESTS
              </button>
              <button
                onClick={() => setActiveTab("referrals")}
                className={`px-3 sm:px-4 py-5 text-xs sm:text-sm font-black uppercase tracking-wider transition border-b-2 whitespace-nowrap flex items-center gap-1.5 ${
                  activeTab === "referrals"
                    ? "border-primary text-primary font-bold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>REFERRALS</span>
                <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 text-[10px] font-black">EARN WORK</span>
              </button>
              <button
                onClick={() => setActiveTab("leaderboard")}
                className={`px-3 sm:px-4 py-5 text-xs sm:text-sm font-black uppercase tracking-wider transition border-b-2 whitespace-nowrap ${
                  activeTab === "leaderboard"
                    ? "border-primary text-primary font-bold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                LEADERBOARD
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              {address ? (
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-card border border-slate-200 dark:border-border text-xs font-mono shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-bold">{userHandle}</span>
                </div>
              ) : (
                <UserConnectButton />
              )}
            </div>

          </div>
        </div>

        {/* Main Workspace Container */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
          
          {/* VIEW TAB 1: MY QUESTS */}
          {activeTab === "my_quests" && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
              
              {/* Main Content Area (3 Cols) */}
              <div className="lg:col-span-3 space-y-6">
                
                {/* Header Banner */}
                <div className="bg-white dark:bg-[#121620] p-6 sm:p-8 rounded-2xl border border-slate-200/80 dark:border-border/60 shadow-sm relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight uppercase text-foreground">
                      MY QUESTS
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-2xl">
                      Complete tasks on WorkChain L2, automatically verify requirements, and claim WORK tokens + NFT Badges on-chain.
                    </p>
                  </div>
                  
                  {/* View Mode Toggle */}
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-muted/40 border border-slate-200 dark:border-border/40 shrink-0">
                    <button
                      onClick={() => setViewMode("list")}
                      className={`p-2 rounded-lg transition text-xs font-bold flex items-center gap-1.5 ${
                        viewMode === "list"
                          ? "bg-white dark:bg-card text-primary shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      title="List View"
                    >
                      <List className="h-4 w-4" />
                      <span>List</span>
                    </button>
                    <button
                      onClick={() => setViewMode("grid")}
                      className={`p-2 rounded-lg transition text-xs font-bold flex items-center gap-1.5 ${
                        viewMode === "grid"
                          ? "bg-white dark:bg-card text-primary shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                      title="Grid View"
                    >
                      <LayoutGrid className="h-4 w-4" />
                      <span>Grid</span>
                    </button>
                  </div>
                </div>

                {/* Search Bar & Filters */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search quests by title, protocol, or keywords..."
                      className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121622] text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition shadow-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto text-xs">
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="rounded-xl border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121622] px-3 py-3 font-semibold text-foreground outline-none focus:border-primary shadow-sm"
                    >
                      <option value="active">All Active</option>
                      <option value="all">All Quests</option>
                      <option value="ended">Ended</option>
                    </select>

                    <select
                      value={rewardFilter}
                      onChange={(e) => setRewardFilter(e.target.value)}
                      className="rounded-xl border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121622] px-3 py-3 font-semibold text-foreground outline-none focus:border-primary shadow-sm"
                    >
                      <option value="all">Any Reward</option>
                      <option value="work">WORK Tokens</option>
                      <option value="nft">NFT Badges</option>
                    </select>
                  </div>
                </div>

                {/* Quests Container */}
                {loadingCampaigns ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-24 rounded-2xl bg-white/60 dark:bg-card/40 border border-slate-200 dark:border-border/40 animate-pulse" />
                    ))}
                  </div>
                ) : filteredCampaigns.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-200 dark:border-border p-12 text-center bg-white dark:bg-card/20 shadow-sm">
                    <Trophy className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                    <h3 className="font-bold text-base">No Quests Found</h3>
                    <p className="text-xs text-muted-foreground mt-1">Try adjusting your search query or filters.</p>
                  </div>
                ) : viewMode === "list" ? (
                  /* High-Density Row List Layout */
                  <div className="space-y-3">
                    {filteredCampaigns.map((c) => {
                      // Accurate progress calculation for this specific quest
                      const campaignTasks = allTasks.filter(t => t.campaign_id === c.id);
                      const campaignTaskIds = new Set(campaignTasks.map(t => t.id));
                      const doneForThisCampaign = userSubmissions.filter(s => campaignTaskIds.has(s.task_id) && s.status === "approved").length;
                      const totalTasksCount = campaignTasks.length > 0 ? campaignTasks.length : 1;
                      const percentComplete = Math.min(100, Math.round((doneForThisCampaign / totalTasksCount) * 100));

                      const endsDate = c.ends_at ? new Date(c.ends_at) : new Date(Date.now() + 14 * 86400 * 1000);
                      const daysLeft = Math.max(1, Math.ceil((endsDate.getTime() - Date.now()) / (1000 * 3600 * 24)));

                      return (
                        <Link
                          key={c.id}
                          to="/chainhub/$campaignId"
                          params={{ campaignId: c.id }}
                          className="group flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] hover:border-primary/60 hover:shadow-lg transition-all duration-200 gap-4 shadow-sm"
                        >
                          {/* Left Info */}
                          <div className="space-y-1 max-w-md">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-primary/10 text-primary border border-primary/20">
                                {c.category || "QUEST"}
                              </span>
                              <span className="text-[11px] text-muted-foreground font-semibold flex items-center gap-1">
                                <Clock className="h-3 w-3" /> Ends in {daysLeft}d
                              </span>
                            </div>
                            <h3 className="font-black text-base uppercase text-foreground tracking-wide group-hover:text-primary transition line-clamp-1">
                              {c.title}
                            </h3>
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {c.description}
                            </p>
                          </div>

                          {/* Middle: Progress & Reward */}
                          <div className="flex items-center gap-6 text-xs shrink-0 w-full sm:w-auto justify-between sm:justify-start pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-border/30">
                            
                            {/* Progress */}
                            <div className="space-y-1 w-32">
                              <div className="flex justify-between text-[11px] font-bold">
                                <span className="text-foreground">{percentComplete}%</span>
                                <span className="text-muted-foreground">{doneForThisCampaign}/{totalTasksCount}</span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-muted/30 overflow-hidden">
                                <div
                                  className="h-full bg-primary rounded-full transition-all duration-300"
                                  style={{ width: `${percentComplete}%` }}
                                />
                              </div>
                            </div>

                            {/* Real WORK Token Reward Tag */}
                            <div className="text-right flex items-center gap-2">
                              <WorkTokenIcon className="h-5 w-5" />
                              <div>
                                <div className="font-black text-sm text-foreground">
                                  {c.reward_summary || "1,000 WORK"}
                                </div>
                                <div className="text-[10px] text-muted-foreground font-medium">NFT Badge Included</div>
                              </div>
                            </div>

                            {/* Action Button */}
                            <Button size="sm" className="rounded-xl font-bold text-xs bg-slate-900 dark:bg-white text-white dark:text-black hover:bg-slate-800 transition">
                              Details <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                            </Button>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  /* Grid Layout */
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredCampaigns.map((c) => {
                      const campaignTasks = allTasks.filter(t => t.campaign_id === c.id);
                      const campaignTaskIds = new Set(campaignTasks.map(t => t.id));
                      const doneForThisCampaign = userSubmissions.filter(s => campaignTaskIds.has(s.task_id) && s.status === "approved").length;
                      const totalTasksCount = campaignTasks.length > 0 ? campaignTasks.length : 1;
                      const percentComplete = Math.min(100, Math.round((doneForThisCampaign / totalTasksCount) * 100));

                      const endsDate = c.ends_at ? new Date(c.ends_at) : new Date(Date.now() + 14 * 86400 * 1000);
                      const daysLeft = Math.max(1, Math.ceil((endsDate.getTime() - Date.now()) / (1000 * 3600 * 24)));

                      return (
                        <div
                          key={c.id}
                          className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] p-6 hover:border-primary/60 hover:shadow-xl transition-all duration-300 shadow-sm"
                        >
                          <div className="space-y-4">
                            <div>
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20 mb-2">
                                {c.category || "QUEST"}
                              </span>
                              <h3 className="font-black font-display text-lg uppercase text-foreground tracking-wide group-hover:text-primary transition line-clamp-2">
                                {c.title}
                              </h3>
                              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                                {c.description}
                              </p>
                            </div>

                            <div className="space-y-1.5 pt-2">
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-foreground">{percentComplete}%</span>
                                <span className="text-muted-foreground">
                                  {doneForThisCampaign}/{totalTasksCount} Tasks Done
                                </span>
                              </div>
                              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-muted/30 overflow-hidden">
                                <div
                                  className="h-full bg-primary rounded-full transition-all duration-500"
                                  style={{ width: `${percentComplete}%` }}
                                />
                              </div>
                            </div>

                            <div className="space-y-2 border-t border-slate-100 dark:border-border/40 pt-4 text-xs">
                              <div className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">
                                Rewards
                              </div>
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-2 font-black text-foreground">
                                  <WorkTokenIcon className="h-4 w-4" />
                                  <span>{c.reward_summary || "1,000 WORK"}</span>
                                </div>
                                <div className="flex items-center gap-2 text-muted-foreground font-medium">
                                  <Award className="h-3.5 w-3.5 text-primary" />
                                  <span>Special Pioneer NFT Badge</span>
                                </div>
                              </div>
                              <div className="text-[11px] text-muted-foreground pt-1 flex items-center gap-1 font-semibold">
                                <Clock className="h-3 w-3 text-muted-foreground" /> Ends: {daysLeft} Days
                              </div>
                            </div>
                          </div>

                          <div className="pt-6">
                            <Link
                              to="/chainhub/$campaignId"
                              params={{ campaignId: c.id }}
                              className="block w-full"
                            >
                              <Button className="w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider bg-slate-900 dark:bg-white text-white dark:text-black hover:bg-slate-800 transition shadow-md">
                                View Details
                              </Button>
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

              </div>

              {/* Right Sidebar — 100% Real Database Data */}
              <div className="space-y-6">
                
                {/* User Progress Widget */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] p-6 space-y-4 shadow-sm">
                  <h3 className="font-black text-sm uppercase tracking-wider text-foreground border-b border-slate-100 dark:border-border/40 pb-3 flex items-center justify-between">
                    <span>USER PROGRESS</span>
                    <Activity className="h-4 w-4 text-primary" />
                  </h3>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-center py-1">
                      <span className="font-bold text-muted-foreground uppercase">PROFILE</span>
                      <span className="font-mono font-bold text-foreground truncate max-w-[140px] text-right">{userHandle}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-t border-slate-100 dark:border-border/30">
                      <span className="font-bold text-muted-foreground uppercase">LEVEL</span>
                      <span className="font-black text-base text-primary">{userLevel}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-t border-slate-100 dark:border-border/30">
                      <span className="font-bold text-muted-foreground uppercase">XP</span>
                      <span className="font-bold text-foreground">{userXp.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-t border-slate-100 dark:border-border/30">
                      <span className="font-bold text-muted-foreground uppercase">QUESTS DONE</span>
                      <span className="font-bold text-foreground">{totalQuestsDone}/{Math.max(campaigns.length, 1)}</span>
                    </div>
                  </div>
                </div>

                {/* Upcoming Rewards Widget */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] p-6 space-y-3 shadow-sm">
                  <h3 className="font-black text-sm uppercase tracking-wider text-foreground border-b border-slate-100 dark:border-border/40 pb-3 flex items-center justify-between">
                    <span>UPCOMING REWARDS</span>
                    <Trophy className="h-4 w-4 text-amber-500" />
                  </h3>

                  {pendingSubmissions.length > 0 ? (
                    <div className="space-y-2">
                      {pendingSubmissions.map(s => (
                        <div key={s.id} className="p-3 rounded-xl border border-slate-200 dark:border-border/40 bg-slate-50 dark:bg-card/30 text-xs flex justify-between items-center">
                          <div>
                            <div className="font-bold text-foreground">Pending Approval</div>
                            <div className="text-[10px] text-muted-foreground font-mono">{s.id.slice(0, 8)}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 uppercase">
                            Reviewing
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-4 text-center text-xs text-muted-foreground italic">
                      Complete open quest tasks to unlock WORK token rewards & NFT badges!
                    </div>
                  )}
                </div>

              </div>

            </div>
          )}

          {/* VIEW TAB 2: LEADERBOARD */}
                {/* Tab Content: Referrals & Growth Engine */}
      {activeTab === "referrals" && (
        <ChainHubReferralsTab address={address} wnsName={userProfile?.wns_domain} />
      )}

      {activeTab === "leaderboard" && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-[#121620] p-6 sm:p-8 rounded-2xl border border-slate-200/80 dark:border-border/60 shadow-sm">
                <h1 className="text-3xl font-black font-display uppercase tracking-tight text-foreground flex items-center gap-2">
                  <Trophy className="h-7 w-7 text-amber-500" /> QUEST LEADERBOARD
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Top participants ranked by completed tasks, XP earned, and WORK token rewards claimed on WorkChain L2.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] overflow-hidden shadow-sm">
                {loadingLeaderboard ? (
                  <div className="p-12 text-center text-sm text-muted-foreground">Loading leaderboard rankings...</div>
                ) : leaderboard.length === 0 ? (
                  <div className="p-12 text-center text-sm text-muted-foreground">
                    No completed tasks recorded on the leaderboard yet. Be the first to complete a quest!
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-card/60 text-muted-foreground uppercase text-[10px] font-bold border-b border-slate-200 dark:border-border/60">
                        <tr>
                          <th className="py-4 px-6">Rank</th>
                          <th className="py-4 px-6">Participant Wallet</th>
                          <th className="py-4 px-6 text-center">Approved Tasks</th>
                          <th className="py-4 px-6 text-center">Total XP</th>
                          <th className="py-4 px-6 text-right">WORK Earned</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-border/30">
                        {leaderboard.map((item, idx) => {
                          const isCurrentUser = address && item.address === address.toLowerCase();
                          return (
                            <tr key={item.address} className={isCurrentUser ? "bg-primary/5 font-bold" : "hover:bg-slate-50/50 dark:hover:bg-card/20"}>
                              <td className="py-4 px-6 font-black text-sm">
                                {idx === 0 ? "🥇 #1" : idx === 1 ? "🥈 #2" : idx === 2 ? "🥉 #3" : `#${idx + 1}`}
                              </td>
                              <td className="py-4 px-6 font-mono font-bold">
                                {shortAddress(item.address)} {isCurrentUser && "(YOU)"}
                              </td>
                              <td className="py-4 px-6 text-center font-bold">{item.approvedCount}</td>
                              <td className="py-4 px-6 text-center font-bold text-primary">{item.xp} XP</td>
                              <td className="py-4 px-6 text-right font-black text-amber-600 dark:text-amber-400 flex items-center justify-end gap-1.5">
                                <WorkTokenIcon className="h-4 w-4" /> {item.workEarned.toLocaleString()} WORK
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

      </div>
    </ResponsiveLayout>
  );
}


function ChainHubReferralsTab({ address, wnsName }: { address?: string; wnsName?: string | null }) {
  const [copied, setCopied] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const qc = useQueryClient();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["chainhub-referral-stats", address],
    queryFn: () => getReferralStats(address),
    enabled: !!address,
    refetchInterval: 10_000,
  });

  const referralCode = wnsName || address || "";
  const referralLink = typeof window !== "undefined"
    ? `${window.location.origin}/chainhub?ref=${encodeURIComponent(referralCode)}`
    : `https://workchain.website/chainhub?ref=${referralCode}`;

  const copyToClipboard = () => {
    if (typeof navigator !== "undefined") {
      navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast.success("Referral link copied to clipboard!");
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const shareOnX = () => {
    const text = encodeURIComponent(`Join me on WorkChain L2 — The sovereign decentralized freelancing and bounties network! Complete quests and earn WORK tokens: ${referralLink}`);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank");
  };

  const shareOnTelegram = () => {
    const text = encodeURIComponent(`Join me on WorkChain L2! Complete quests and earn WORK tokens: ${referralLink}`);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${text}`, "_blank");
  };

  const handleClaim = async () => {
    if (!address) return;
    setClaiming(true);
    try {
      const res = await claimReferralRewards(address);
      toast.success(`Successfully claimed ${res.claimedAmount} WORK from the Distribution Contract pool!`);
      qc.invalidateQueries({ queryKey: ["chainhub-referral-stats", address] });
      qc.invalidateQueries({ queryKey: ["profile", address] });
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to claim referral rewards");
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Card */}
      <div className="rounded-3xl border border-primary/30 bg-gradient-to-br from-primary/10 via-card to-background p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-primary/20 text-primary border border-primary/30 shrink-0">
              <Gift className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-black text-xl sm:text-2xl text-foreground">ChainHub Affiliate &amp; Referral Program</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-600 uppercase">
                  DC Pool Funded
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Invite builders, clients, and freelancers. Earn <strong>{stats?.rewardPerReferral ?? 50} WORK</strong> for every referee who proves their identity by registering a <strong>.work</strong> name. Unverified sign-ups earn nothing.
              </p>
            </div>
          </div>

          <button
            onClick={handleClaim}
            disabled={claiming || !stats || stats.claimableWork <= 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow hover:opacity-95 transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
          >
            {claiming ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Coins className="h-3.5 w-3.5" />}
            <span>
              {stats && stats.claimableWork > 0
                ? `Claim ${stats.claimableWork} WORK Rewards`
                : "No Claimable Rewards Yet"}
            </span>
          </button>
        </div>

        {/* Share Link Bar */}
        <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Your Sovereign Referral Link</span>
            {wnsName && <span className="text-emerald-500 font-mono">Mapped to {wnsName}</span>}
          </label>

          <div className="flex flex-col sm:flex-row items-center gap-2">
            <div className="w-full flex-1 rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 font-mono text-xs text-foreground truncate select-all">
              {referralLink}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                onClick={copyToClipboard}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-foreground text-background font-bold text-xs hover:bg-primary hover:text-primary-foreground transition shadow-sm cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied!" : "Copy Link"}</span>
              </button>

              <button
                onClick={shareOnX}
                className="p-2.5 rounded-xl border border-border hover:bg-muted text-foreground transition cursor-pointer"
                title="Share on X (Twitter)"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/60">
          <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Referees</span>
            <div className="text-base sm:text-xl font-mono font-black text-foreground flex items-center gap-1.5">
              <Users className="h-4 w-4 text-primary" />
              <span>{stats?.totalInvited ?? 0}</span>
            </div>
            <p className="text-[10px] text-muted-foreground">Registered via your link</p>
          </div>

          <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Qualified</span>
            <div className="text-base sm:text-xl font-mono font-black text-emerald-600 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>{stats?.qualifiedCount ?? 0}</span>
            </div>
            <p className="text-[10px] text-muted-foreground">Own a .work name</p>
          </div>

          <div className="p-3.5 rounded-xl bg-card border border-border space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Earned</span>
            <div className="text-base sm:text-xl font-mono font-black text-primary">
              {(stats?.totalEarnedWork ?? 0).toLocaleString()} WORK
            </div>
            <p className="text-[10px] text-muted-foreground">From referral engine</p>
          </div>

          <div className="p-3.5 rounded-xl bg-card border border-emerald-500/30 bg-emerald-500/5 space-y-1">
            <span className="text-[10px] uppercase font-bold text-emerald-600">Claimable Pool</span>
            <div className="text-base sm:text-xl font-mono font-black text-emerald-600">
              {(stats?.claimableWork ?? 0).toLocaleString()} WORK
            </div>
            <p className="text-[10px] text-muted-foreground">Ready to withdraw to L2</p>
          </div>
        </div>
      </div>

      {/* Referees List */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" /> Your Referred Network ({stats?.referees?.length ?? 0})
        </h3>

        {(!stats || stats.referees.length === 0) ? (
          <div className="py-8 text-center text-xs text-muted-foreground space-y-1">
            <Users className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="font-semibold text-foreground">No referees yet</p>
            <p>Share your link above with friends and colleagues to start earning WORK rewards!</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {stats.referees.map((r, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-mono font-bold text-foreground">{shortAddress(r.address)}</div>
                  <div className="text-[10px] text-muted-foreground">{new Date(r.timestamp).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-3">
                  {r.qualified ? (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 font-bold text-[10px]">
                      +{r.rewardEarned} WORK{r.claimed ? " · claimed" : ""}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-bold text-[10px]">
                      Pending
                    </span>
                  )}
                  <span className="font-medium text-muted-foreground text-[11px]">{r.qualificationStep}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
