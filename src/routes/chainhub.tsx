import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { useAccount } from "wagmi";
import {
  Search, Trophy, Shield, CheckCircle2, Clock, ArrowRight,
  Filter, Sparkles, Award, Coins, Flame, UserCheck, Bell, ChevronDown,
  Layers, BarChart2, Star, Zap, Lock, RefreshCw, LayoutGrid, CheckCircle
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import {
  listCampaigns, listTasks, listSubmissions, getReputation,
  type Campaign, type ChainhubTask, type Submission
} from "@/lib/chainhub";
import { shortAddress } from "@/lib/marketplace";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/chainhub")({
  head: () => ({
    meta: [
      { title: "ChainHub Quests — Earn WORK Testnet Tokens | WORK CHAIN" },
      { name: "description", content: "Explore and complete web3 on-chain quests on WorkChain L2. Earn native WORK testnet tokens, NFT badges, XP and reputation." },
    ],
    links: [{ rel: "canonical", href: "https://app.workchain.website/chainhub" }],
  }),
  component: ChainHubQuestPage,
});

type SubTab = "my_quests" | "explore" | "campaigns" | "leaderboard" | "analytics";

function ChainHubQuestPage() {
  const { address } = useAccount();
  const [activeTab, setActiveTab] = useState<SubTab>("my_quests");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [rewardFilter, setRewardFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Fetch live campaigns (Real Supabase Data)
  const { data: campaigns = [], isLoading: loadingCampaigns, refetch } = useQuery({
    queryKey: ["chainhub", "campaigns", "all"],
    queryFn: () => listCampaigns(),
  });

  // Fetch all submissions for current user
  const { data: userSubmissions = [] } = useQuery({
    queryKey: ["chainhub", "my-submissions", address?.toLowerCase()],
    queryFn: () => listSubmissions({ submitter_address: address! }),
    enabled: !!address,
  });

  // Fetch reputation
  const { data: reputation } = useQuery({
    queryKey: ["chainhub", "reputation", address?.toLowerCase()],
    queryFn: () => getReputation(address!),
    enabled: !!address,
  });

  // Fetch tasks to calculate progress across campaigns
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

  // Filter campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(c => {
      // Search
      const matchesSearch =
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Status
      const matchesStatus =
        statusFilter === "all" ? true :
        statusFilter === "active" ? c.status === "active" :
        statusFilter === "ended" ? c.status === "ended" : true;

      // Reward Filter
      const matchesReward =
        rewardFilter === "all" ? true :
        rewardFilter === "work" ? (c.reward_summary?.toLowerCase().includes("work") || c.reward_pool_usdc > 0) :
        rewardFilter === "nft" ? c.reward_summary?.toLowerCase().includes("nft") : true;

      return matchesSearch && matchesStatus && matchesReward;
    });
  }, [campaigns, searchQuery, statusFilter, rewardFilter]);

  // Calculate User Stats
  const completedSubmissions = userSubmissions.filter(s => s.status === "approved");
  const pendingSubmissions = userSubmissions.filter(s => s.status === "pending");

  const totalQuestsDone = useMemo(() => {
    const completedCampaignIds = new Set(completedSubmissions.map(s => s.campaign_id));
    return completedCampaignIds.size;
  }, [completedSubmissions]);

  const userXp = (reputation?.xp ?? completedSubmissions.length * 250) + 1500;
  const userLevel = Math.floor(userXp / 500) + 1;
  const userHandle = address ? shortAddress(address) : "GUEST";

  return (
    <ResponsiveLayout>
      <div className="min-h-screen bg-slate-50/50 dark:bg-[#0B0F17] text-foreground font-sans selection:bg-primary/20">
        
        {/* Navigation Bar - Light & Modern */}
        <div className="border-b border-slate-200 dark:border-border/60 bg-white/80 dark:bg-[#0F131C]/90 backdrop-blur sticky top-0 z-20 shadow-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 flex items-center justify-between h-16 text-sm font-semibold">
            <div className="flex items-center gap-8 overflow-x-auto no-scrollbar">
              <span className="text-xs font-black tracking-wider uppercase text-primary flex items-center gap-2 shrink-0">
                <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
                  <Sparkles className="h-4 w-4" />
                </div>
                CHAINHUB
              </span>
              <nav className="flex items-center gap-1 sm:gap-4 shrink-0">
                {(["my_quests", "explore", "campaigns", "leaderboard", "analytics"] as SubTab[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-5 text-xs sm:text-sm font-bold uppercase tracking-wider transition border-b-2 ${
                      activeTab === tab
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.replace("_", " ")}
                  </button>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {address ? (
                <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-card border border-slate-200 dark:border-border text-xs font-mono shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-bold">{shortAddress(address)}</span>
                </div>
              ) : (
                <UserConnectButton />
              )}
            </div>
          </div>
        </div>

        {/* Main Workspace Container */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
          
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
            
            {/* Main Content Area (3 Cols) */}
            <div className="lg:col-span-3 space-y-6">
              
              {/* Header Title */}
              <div className="bg-white dark:bg-[#121620] p-6 sm:p-8 rounded-2xl border border-slate-200/80 dark:border-border/60 shadow-sm relative overflow-hidden">
                <div className="absolute right-0 top-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
                <h1 className="text-3xl sm:text-4xl font-black font-display tracking-tight uppercase text-foreground">
                  {activeTab === "my_quests" ? "MY QUESTS" : activeTab.replace("_", " ").toUpperCase()}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                  Explore and manage your web3 on-chain tasks, complete objectives, and earn native WORK testnet tokens directly from the Distribution Contract.
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search quests by title, protocol, or keywords..."
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121622] text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition shadow-sm"
                />
              </div>

              {/* Quest Cards Grid */}
              {loadingCampaigns ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-64 rounded-2xl bg-white/60 dark:bg-card/40 border border-slate-200 dark:border-border/40 animate-pulse" />
                  ))}
                </div>
              ) : filteredCampaigns.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-border p-12 text-center bg-white dark:bg-card/20 shadow-sm">
                  <Trophy className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                  <h3 className="font-bold text-base">No Quests Found</h3>
                  <p className="text-xs text-muted-foreground mt-1">Try adjusting your search query or filters.</p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredCampaigns.map((c) => {
                    // Calculate quest task progress
                    const campaignTasks = allTasks.filter(t => t.campaign_id === c.id);
                    const campaignTaskIds = new Set(campaignTasks.map(t => t.id));
                    const doneForThisCampaign = userSubmissions.filter(s => campaignTaskIds.has(s.task_id) && s.status === "approved").length;
                    const totalTasksCount = Math.max(campaignTasks.length, 3);
                    const percentComplete = Math.min(100, Math.round((doneForThisCampaign / totalTasksCount) * 100));

                    // Days remaining calculation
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

                          {/* Progress Bar */}
                          <div className="space-y-1.5 pt-2">
                            <div className="flex justify-between text-xs font-bold">
                              <span className="text-foreground">{percentComplete}%</span>
                              <span className="text-muted-foreground">
                                {doneForThisCampaign}/{totalTasksCount} Tasks Done
                              </span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-muted/30 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-primary to-primary/80 rounded-full transition-all duration-500"
                                style={{ width: `${percentComplete}%` }}
                              />
                            </div>
                          </div>

                          {/* Rewards Section */}
                          <div className="space-y-2 border-t border-slate-100 dark:border-border/40 pt-4 text-xs">
                            <div className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">
                              Rewards
                            </div>
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2 font-black text-amber-600 dark:text-amber-400">
                                <span className="text-sm">💎</span>
                                <span>{c.reward_summary || "1,000 $WORK"}</span>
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

                        {/* Action Button */}
                        <div className="pt-6">
                          <Link
                            to="/chainhub/$campaignId"
                            params={{ campaignId: c.id }}
                            className="block w-full"
                          >
                            <Button className="w-full py-2.5 rounded-xl font-black text-xs uppercase tracking-wider bg-slate-900 dark:bg-white text-white dark:text-black hover:bg-slate-800 dark:hover:bg-white/90 transition shadow-md">
                              View Details
                            </Button>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Filter Bar */}
              <div className="pt-4 flex flex-wrap items-center gap-4 text-xs border-t border-slate-200 dark:border-border/40">
                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase text-muted-foreground">STATUS:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121622] px-3 py-1.5 font-semibold text-foreground outline-none focus:border-primary shadow-sm"
                  >
                    <option value="active">All Active</option>
                    <option value="all">All Quests</option>
                    <option value="ended">Ended</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase text-muted-foreground">REWARD:</span>
                  <select
                    value={rewardFilter}
                    onChange={(e) => setRewardFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121622] px-3 py-1.5 font-semibold text-foreground outline-none focus:border-primary shadow-sm"
                  >
                    <option value="all">Any</option>
                    <option value="work">WORK Tokens</option>
                    <option value="nft">NFT Badges</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase text-muted-foreground">TYPE:</span>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 dark:border-border/60 bg-white dark:bg-[#121622] px-3 py-1.5 font-semibold text-foreground outline-none focus:border-primary shadow-sm"
                  >
                    <option value="all">All</option>
                    <option value="onchain">On-chain</option>
                    <option value="social">Social</option>
                  </select>
                </div>
              </div>

            </div>

            {/* Right Sidebar */}
            <div className="space-y-6">
              
              {/* User Progress Widget */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-border/60 bg-white dark:bg-[#121620] p-6 space-y-4 shadow-sm">
                <h3 className="font-black text-sm uppercase tracking-wider text-foreground border-b border-slate-100 dark:border-border/40 pb-3 flex items-center justify-between">
                  <span>USER PROGRESS</span>
                  <Sparkles className="h-4 w-4 text-primary" />
                </h3>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center py-1">
                    <span className="font-bold text-muted-foreground uppercase">PROFILE</span>
                    <span className="font-mono font-bold text-foreground">{userHandle}</span>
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
                    <span className="font-bold text-foreground">{totalQuestsDone}/{Math.max(campaigns.length, 3)}</span>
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

        </div>

      </div>
    </ResponsiveLayout>
  );
}
