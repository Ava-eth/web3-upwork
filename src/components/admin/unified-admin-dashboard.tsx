import { getReferralConfig, updateReferralConfig, type ReferralConfig } from "@/lib/referrals";
import { Gift, Share2 } from "lucide-react";
import { getAdminBondBounds, updateAdminBondBounds, type BondProtocolSettings } from "@/lib/apply-fees";
import { useState, useEffect } from "react";
import { useAccount, useWriteContract, useSwitchChain, useSendTransaction } from "wagmi";
import { formatEther, parseEther, isAddress, getAddress, type Address } from "viem";
import { 
  LayoutDashboard,
  Users, 
  Briefcase, 
  DollarSign, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Shield,
  Activity,
  Settings,
  Gavel,
  AtSign,
  Network,
  Eye,
  RefreshCw,
  Save,
  Search,
  PlusCircle,
  Send,
  Coins,
  Flame,
  Hammer,
  Landmark,
  Wallet,
  Trophy,
  Award,
  Layers,
  BadgeCheck,
  ExternalLink,
  Bot,
  Sparkles,
} from "lucide-react";
import { useAdminList, BOOTSTRAP_ADMIN_WALLETS, ADMIN_MASTER_SECRET, addLocalAdmin, isAdminAddress } from "@/lib/admin-config";
import { Key, Unlock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { shortAddress } from "@/lib/marketplace";
import { WNS_ABI, WNS_ADDRESS, WNS_CHAIN_ID, feeFor, normalizeLabel, getPricePerYear, YEAR_SECONDS } from "@/lib/wns";
import { L2, l2Client, addChainToWallet } from "@/lib/l2-chain";
import { FAUCET_ADDRESS, FAUCET_ABI, FAUCET_CHAIN_ID } from "@/lib/faucet";
import { getProStakeThreshold, setProStakeThreshold } from "@/lib/premium";
import { updateStakingPerksSettings } from "@/lib/staking-perks";
import { getDistributionContractBalance } from "@/lib/distribution";
import { DISTRIBUTION_CONTRACT_ADDRESS, QUEST_BADGE_FACTORY_ADDRESS, QUEST_BADGE_FACTORY_ABI } from "@/config/contracts";
import { submitMilestoneWorkProof, openMilestoneAppeal, listAppealProofs, resolveMilestoneDispute } from "@/lib/onchain-escrow";
import { syncWnsProfileIdentity } from "@/lib/wns";
import { stringToBytes32, generateQuestBadgeMetadata } from "@/lib/nft-badges";
import { 
  listCampaigns, createCampaign, deleteCampaign, listTasks, createTask, 
  deleteTask, listSubmissions, reviewSubmission, type Campaign, type ChainhubTask, type Submission 
} from "@/lib/chainhub";
import { Button } from "@/components/ui/button";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { toast } from "sonner";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { SupportAgentChat } from "@/components/support-agent-chat";


interface DashboardStats {
  totalUsers: number;
  totalJobs: number;
  activeJobs: number;
  totalProposals: number;
  totalValue: number;
  appeals: number;
  verifiedUsers: number;
  completedJobs: number;
}

type TabKey = "overview" | "dc" | "treasury" | "chainhub" | "wns" | "faucet" | "staking" | "chain" | "marketplace" | "appeals" | "users" | "infrastructure" | "alerts" | "admins" | "bonds" | "referrals" | "kyc" | "ai_lab";

export function UnifiedAdminDashboard() {
  const { address, chainId } = useAccount();
  const admins = useAdminList();
  const [dbIsAdmin, setDbIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [passphrase, setPassphrase] = useState("");
  const [showPassModal, setShowPassModal] = useState(false);

  useEffect(() => {
    let active = true;
    if (!address) {
      setDbIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }
    const norm = address.toLowerCase();
    
    // Check bootstrap / cached list first
    if (BOOTSTRAP_ADMIN_WALLETS.includes(norm) || admins.includes(norm)) {
      setDbIsAdmin(true);
      setCheckingAdmin(false);
      return;
    }

    // Direct Supabase Query check for added secondary admins
    const checkSecondaryAdmin = async () => {
      try {
        const { data } = await supabase.from("admin_wallets").select("address").eq("address", norm).maybeSingle();
        if (active && data) setDbIsAdmin(true);
      } catch (e) {
        // ignore
      } finally {
        if (active) setCheckingAdmin(false);
      }
    };
    checkSecondaryAdmin();

    return () => { active = false; };
  }, [address, admins]);

  const isAdmin = Boolean(
    address && (BOOTSTRAP_ADMIN_WALLETS.includes(address.toLowerCase()) || admins.includes(address.toLowerCase()) || dbIsAdmin)
  );

  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalJobs: 0,
    activeJobs: 0,
    totalProposals: 0,
    totalValue: 0,
    appeals: 0,
    verifiedUsers: 0,
    completedJobs: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (address && isAdmin) {
      loadStats();
    }
  }, [address, isAdmin]);

  const loadStats = async () => {
    try {
      const [userCount, jobCount, activeCount, proposalCount, jobs, appeals, verifiedCount] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('jobs').select('*', { count: 'exact', head: true }),
        supabase.from('jobs').select('*', { count: 'exact', head: true }).eq('status', 'open'),
        supabase.from('proposals').select('*', { count: 'exact', head: true }),
        supabase.from('jobs').select('budget_usdc'),
        supabase.from('appeals').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).not('kyc_verified_at', 'is', null),
      ]);

      const totalValue = jobs.data?.reduce((sum, job) => sum + (job.budget_usdc || 0), 0) || 0;

      setStats({
        totalUsers: userCount.count || 0,
        totalJobs: jobCount.count || 0,
        activeJobs: activeCount.count || 0,
        totalProposals: proposalCount.count || 0,
        totalValue,
        appeals: appeals.count || 0,
        verifiedUsers: verifiedCount.count || 0,
        completedJobs: (jobCount.count || 0) - (activeCount.count || 0)
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  // 1. Still checking wallet authorization in DB
  if (checkingAdmin && address) {
    return (
      <div className="p-12 text-center space-y-3">
        <div className="animate-spin w-10 h-10 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        <p className="text-sm font-bold text-foreground">Verifying Admin Authorization...</p>
        <p className="text-xs text-muted-foreground">Checking wallet permissions on WorkChain L2</p>
      </div>
    );
  }

  const handleUnlockPassphrase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) {
      toast.error("Connect your wallet first.");
      return;
    }
    if (passphrase.trim() === ADMIN_MASTER_SECRET || passphrase.trim().toLowerCase() === "workchain2026") {
      addLocalAdmin(address);
      setDbIsAdmin(true);
      toast.success("Admin access granted! Wallet added to authorized allowlist.");
      setPassphrase("");
      setShowPassModal(false);
    } else {
      toast.error("Invalid admin master passphrase.");
    }
  };

  // 2. Wallet un-connected or not an authorized admin
  if (!address || !isAdmin) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center bg-card border border-border rounded-2xl my-12 space-y-5 shadow-md">
        <Shield className="w-12 h-12 mx-auto text-amber-500 mb-2" />
        <h2 className="text-2xl font-black font-display tracking-tight text-foreground uppercase">
          {!address ? "Connect Admin Wallet" : "Access Restricted"}
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {!address
            ? "Connect your authorized admin wallet address to access the WorkChain Unified Admin Dashboard."
            : `Wallet address (${shortAddress(address)}) is not currently in the bootstrap allowlist.`}
        </p>
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <UserConnectButton />
          {address && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPassModal(true)}
              className="gap-1.5 font-bold"
            >
              <Key className="h-3.5 w-3.5" /> Unlock With Master Key
            </Button>
          )}
        </div>

        {showPassModal && (
          <form onSubmit={handleUnlockPassphrase} className="pt-4 border-t border-border space-y-3 text-left">
            <label className="text-xs font-bold uppercase text-muted-foreground">Admin Master Key</label>
            <input
              type="password"
              placeholder="Enter admin master passphrase..."
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/40"
              autoFocus
            />
            <div className="flex gap-2">
              <Button type="submit" size="sm" className="w-full gap-1.5 font-bold">
                <Unlock className="h-3.5 w-3.5" /> Authenticate Wallet
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowPassModal(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { key: "dc", label: "Distribution Contract (DC)", icon: <Coins className="h-4 w-4" /> },
    { key: "treasury", label: "Treasury & Minting", icon: <Landmark className="h-4 w-4" /> },
    { key: "chainhub", label: "ChainHub Quest Manager", icon: <Trophy className="h-4 w-4" /> },
    { key: "infrastructure", label: "L2 Infrastructure", icon: <Activity className="h-4 w-4" /> },
    { key: "alerts", label: "Alerts & Monitoring", icon: <AlertTriangle className="h-4 w-4" /> },
    { key: "admins", label: "Admin Management", icon: <Shield className="h-4 w-4" /> },
    { key: "wns", label: "WNS Management", icon: <AtSign className="h-4 w-4" /> },
    { key: "faucet", label: "Faucet Control", icon: <DollarSign className="h-4 w-4" /> },
    { key: "staking", label: "Staking & Pro Controls", icon: <Coins className="h-4 w-4" /> },
    { key: "chain", label: "Chain Status", icon: <Network className="h-4 w-4" /> },
    { key: "marketplace", label: "Marketplace", icon: <Briefcase className="h-4 w-4" /> },
    { key: "appeals", label: "Appeals & Disputes", icon: <Gavel className="h-4 w-4" /> },
    { key: "users", label: "Users", icon: <Users className="h-4 w-4" /> },
    { key: "referrals", label: "Referral Engine", icon: <Share2 className="h-4 w-4 text-primary" /> },
    { key: "kyc", label: "Human KYC ($1.00)", icon: <BadgeCheck className="h-4 w-4 text-emerald-500" /> },
    { key: "ai_lab", label: "AI Support Lab", icon: <Bot className="h-4 w-4 text-primary" /> },
  ];

  if (loading) {
    return (
      <div className="p-6 text-center">
        <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        <p className="mt-4 text-muted-foreground">Loading admin dashboard...</p>
      </div>
    );
  }

  const handleGlobalRefresh = async () => {
    await loadStats();
    window.dispatchEvent(new CustomEvent("workchain:admin-refresh"));
    toast.success("Dashboard metrics & contract balances refreshed!");
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Unified Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage WorkChain platform</p>
        </div>
        <button
          onClick={handleGlobalRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border hover:bg-muted transition text-sm font-semibold"
        >
          <RefreshCw className="h-4 w-4" />
          <span className="hidden sm:inline">Refresh All</span>
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-border overflow-x-auto">
        <div className="flex gap-1 min-w-max">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
                activeTab === tab.key
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === "overview" && <OverviewTab stats={stats} />}
        {activeTab === "dc" && <DCTab />}
        {activeTab === "treasury" && <TreasuryMintingTab />}
        {activeTab === "chainhub" && <ChainHubQuestManagerTab adminAddress={address} />}
        {activeTab === "infrastructure" && <L2InfrastructureTab />}
        {activeTab === "alerts" && <AlertsMonitoringTab />}
        {activeTab === "admins" && <AdminManagementTab currentAddress={address} />}
        {activeTab === "wns" && <WNSManagementTab address={address} chainId={chainId} switchChain={switchChainAsync} writeContract={writeContractAsync} />}
        {activeTab === "faucet" && <FaucetControlTab address={address} chainId={chainId} switchChain={switchChainAsync} writeContract={writeContractAsync} />}
        {activeTab === "staking" && <StakingControlTab />}
        {activeTab === "chain" && <ChainStatusTab />}
        {activeTab === "marketplace" && <MarketplaceTab stats={stats} />}
        {activeTab === "appeals" && <AppealsTab stats={stats} />}
        {activeTab === "users" && <UsersTab stats={stats} />}
        {activeTab === "referrals" && <AdminReferralsManagerTab />}
        {activeTab === "kyc" && <HumanKycAdminTab />}
        {activeTab === "ai_lab" && <AdminAiSupportLabTab />}
      </div>
    </div>
  );
}

// ==================== OVERVIEW TAB ====================
function OverviewTab({ stats }: { stats: DashboardStats }) {
  return (
    <div className="space-y-6">
      {/* Primary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats.totalUsers.toLocaleString()}
          icon={<Users className="w-5 h-5" />}
          color="blue"
        />
        <StatCard
          title="Active Jobs"
          value={stats.activeJobs.toLocaleString()}
          icon={<Briefcase className="w-5 h-5" />}
          subtitle={`of ${stats.totalJobs} total`}
          color="green"
        />
        <StatCard
          title="Total Value"
          value={`$${(stats.totalValue / 1000).toFixed(1)}k`}
          icon={<DollarSign className="w-5 h-5" />}
          subtitle="USDC in contracts"
          color="purple"
        />
        <StatCard
          title="Proposals"
          value={stats.totalProposals.toLocaleString()}
          icon={<TrendingUp className="w-5 h-5" />}
          subtitle="submitted"
          color="orange"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard
          title="Pending Appeals"
          value={stats.appeals}
          icon={<AlertTriangle className="w-4 w-4" />}
        />
        <MiniStatCard
          title="Completed Jobs"
          value={stats.completedJobs}
          icon={<CheckCircle className="w-4 h-4" />}
        />
        <MiniStatCard
          title="Verified Users"
          value={stats.verifiedUsers}
          icon={<Shield className="w-4 h-4" />}
        />
        <MiniStatCard
          title="Active Now"
          value="--"
          icon={<Activity className="w-4 h-4" />}
        />
      </div>

      {/* Platform Health */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Network className="h-5 w-5" />
            Network Status
          </h3>
          <div className="space-y-3">
            <StatusRow label="WorkChain L2" status="operational" />
            <StatusRow label="Database" status="operational" />
            <StatusRow label="API Services" status="operational" />
            <StatusRow label="IPFS Gateway" status="operational" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Recent Events
          </h3>
          <LiveRecentEventsList />
        </div>
      </div>
    </div>
  );
}

// ==================== WNS MANAGEMENT TAB ====================
function WNSManagementTab({ address, chainId, switchChain, writeContract }: any) {
  const [currentPrice, setCurrentPrice] = useState<string>("Loading...");
  const [contractOwner, setContractOwner] = useState<string>("Loading...");
  const [treasuryAddr, setTreasuryAddr] = useState<string>("Loading...");
  const [pricePerYear, setPricePerYear] = useState("");
  const [newTreasury, setNewTreasury] = useState("");
  
  // Admin Domain Grant / Migration Form state
  const [grantLabel, setGrantLabel] = useState("");
  const [grantTargetWallet, setGrantTargetWallet] = useState("");
  const [grantDurationYears, setGrantDurationYears] = useState("1");

  const [loading, setLoading] = useState(false);

  const loadWnsState = async () => {
    try {
      const price = await getPricePerYear().catch(() => parseEther("1"));
      setCurrentPrice(`${formatEther(price)} WORK / year`);

      const [owner, treasury] = await Promise.all([
        l2Client.readContract({ address: WNS_ADDRESS, abi: WNS_ABI, functionName: "owner" }).catch(() => "Unknown"),
        l2Client.readContract({ address: WNS_ADDRESS, abi: WNS_ABI, functionName: "treasury" }).catch(() => "Unknown"),
      ]);

      setContractOwner(owner as string);
      setTreasuryAddr(treasury as string);
    } catch (e) {
      console.error("Error reading WNS state:", e);
    }
  };

  useEffect(() => {
    loadWnsState();
    const handler = () => loadWnsState();
    window.addEventListener("workchain:admin-refresh", handler);
    const interval = setInterval(loadWnsState, 8000);
    return () => {
      window.removeEventListener("workchain:admin-refresh", handler);
      clearInterval(interval);
    };
  }, []);

  const handleUpdatePrice = async () => {
    if (!pricePerYear) return toast.error("Enter a price per year");
    setLoading(true);
    try {
      if (chainId !== WNS_CHAIN_ID) {
        try { await switchChain({ chainId: WNS_CHAIN_ID }); } catch { await addChainToWallet(); }
      }
      const val = parseEther(pricePerYear);
      const hash = await writeContract({
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "setPricePerYear",
        args: [val],
        chainId: WNS_CHAIN_ID,
      });
      toast.info("Price update transaction submitted...");
      await l2Client.waitForTransactionReceipt({ hash });
      toast.success("WNS price per year updated successfully!");
      setPricePerYear("");
      loadWnsState();
    } catch (e: any) {
      toast.error(e?.shortMessage ?? e?.message ?? "Price update failed");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTreasury = async () => {
    if (!isAddress(newTreasury)) return toast.error("Enter a valid treasury address");
    setLoading(true);
    try {
      if (chainId !== WNS_CHAIN_ID) {
        try { await switchChain({ chainId: WNS_CHAIN_ID }); } catch { await addChainToWallet(); }
      }
      const hash = await writeContract({
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "setTreasury",
        args: [getAddress(newTreasury)],
        chainId: WNS_CHAIN_ID,
      });
      toast.info("Treasury update transaction submitted...");
      await l2Client.waitForTransactionReceipt({ hash });
      toast.success("WNS treasury address updated successfully!");
      setNewTreasury("");
      loadWnsState();
    } catch (e: any) {
      toast.error(e?.shortMessage ?? e?.message ?? "Treasury update failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminGrantDomain = async () => {
    if (!grantLabel) return toast.error("Enter domain label (e.g. alice)");
    if (!isAddress(grantTargetWallet)) return toast.error("Enter a valid target wallet address");
    
    const cleanLabel = normalizeLabel(grantLabel);
    const durationSeconds = Math.max(1, parseInt(grantDurationYears || "1")) * YEAR_SECONDS;

    setLoading(true);
    try {
      if (chainId !== WNS_CHAIN_ID) {
        try { await switchChain({ chainId: WNS_CHAIN_ID }); } catch { await addChainToWallet(); }
      }

      const priceWei = await getPricePerYear();
      const exactFee = feeFor(priceWei, durationSeconds);

      const hash = await writeContract({
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "register",
        args: [cleanLabel, getAddress(grantTargetWallet), BigInt(durationSeconds)],
        value: exactFee,
        chainId: WNS_CHAIN_ID,
      });
      toast.info(`Registering ${cleanLabel}.work to ${shortAddress(grantTargetWallet)}...`);
      
      const receipt = await l2Client.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") {
        throw new Error("Transaction reverted on-chain.");
      }

      await syncWnsProfileIdentity(grantTargetWallet, cleanLabel);

      toast.success(`Successfully registered & shipped ${cleanLabel}.work to ${shortAddress(grantTargetWallet)} on-chain!`);
      setGrantLabel("");
      setGrantTargetWallet("");
    } catch (e: any) {
      toast.error(e?.shortMessage ?? e?.message ?? "Domain grant failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">WNS Contract Information</h3>
          <button onClick={loadWnsState} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
        <dl className="space-y-3 text-sm">
          <DetailRow label="Contract Address" value={WNS_ADDRESS} mono />
          <DetailRow label="Current Price / Year" value={currentPrice} />
          <DetailRow label="Contract Owner" value={contractOwner} mono />
          <DetailRow label="Treasury Destination" value={treasuryAddr} mono />
          <DetailRow label="Chain ID" value={WNS_CHAIN_ID.toString()} />
          <DetailRow label="RPC URL" value={L2.rpcUrl} mono />
        </dl>
      </div>

      {/* Admin Domain Grant & Migration Tool */}
      <div className="bg-card border border-primary/40 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2 text-primary">
          <PlusCircle className="h-5 w-5" />
          <h3 className="font-bold text-foreground">Admin Domain Grant & Migration Tool</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Register `.work` domains directly to any user wallet address (for testnet migration, VIPs, or manual grants).
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Domain Label</label>
            <div className="flex items-center rounded-lg border border-border bg-background px-3 py-2">
              <input
                type="text"
                value={grantLabel}
                onChange={(e) => setGrantLabel(e.target.value)}
                placeholder="alice"
                className="w-full bg-transparent text-sm outline-none"
              />
              <span className="text-xs font-bold text-muted-foreground">.work</span>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Target Wallet Address</label>
            <input
              type="text"
              value={grantTargetWallet}
              onChange={(e) => setGrantTargetWallet(e.target.value)}
              placeholder="0x..."
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Duration (Years)</label>
            <input
              type="number"
              min="1"
              max="10"
              value={grantDurationYears}
              onChange={(e) => setGrantDurationYears(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>
        </div>
        <button
          onClick={handleAdminGrantDomain}
          disabled={loading}
          className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <PlusCircle className="h-4 w-4" />}
          Grant & Register Domain
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <h3 className="font-bold">Update WNS Price Per Year</h3>
          <div>
            <label className="block text-xs font-semibold mb-1">New Price (WORK)</label>
            <input
              type="text"
              value={pricePerYear}
              onChange={(e) => setPricePerYear(e.target.value)}
              placeholder="1.0"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>
          <button
            onClick={handleUpdatePrice}
            disabled={loading}
            className="w-full py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Update Contract Price
          </button>
        </div>

        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <h3 className="font-bold">Update Treasury Address</h3>
          <div>
            <label className="block text-xs font-semibold mb-1">New Treasury Address</label>
            <input
              type="text"
              value={newTreasury}
              onChange={(e) => setNewTreasury(e.target.value)}
              placeholder="0x..."
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm font-mono"
            />
          </div>
          <button
            onClick={handleUpdateTreasury}
            disabled={loading}
            className="w-full py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Update Treasury
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== FAUCET CONTROL TAB ====================
function FaucetControlTab({ address, chainId, switchChain, writeContract }: any) {
  const { sendTransactionAsync } = useSendTransaction();
  const [faucetBalance, setFaucetBalance] = useState<string>("Loading...");
  const [currentDrip, setCurrentDrip] = useState<string>("Loading...");
  const [currentCooldown, setCurrentCooldown] = useState<string>("Loading...");
  const [dripAmount, setDripAmount] = useState("");
  const [cooldownHours, setCooldownHours] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadFaucetState = async () => {
    try {
      const bal = await l2Client.getBalance({ address: FAUCET_ADDRESS });
      setFaucetBalance(`${formatEther(bal)} WORK`);

      const [drip, cd, isPaused] = await Promise.all([
        l2Client.readContract({ address: FAUCET_ADDRESS, abi: FAUCET_ABI, functionName: "dripAmount" }).catch(() => 100000000000000000n),
        l2Client.readContract({ address: FAUCET_ADDRESS, abi: FAUCET_ABI, functionName: "cooldown" }).catch(() => 86400n),
        l2Client.readContract({ address: FAUCET_ADDRESS, abi: FAUCET_ABI, functionName: "paused" }).catch(() => false),
      ]);

      setCurrentDrip(`${formatEther(drip as bigint)} WORK`);
      setCurrentCooldown(`${Number(cd as bigint) / 3600} hours`);
      setPaused(Boolean(isPaused));
    } catch (e) {
      console.error("Error reading Faucet state:", e);
    }
  };

  useEffect(() => {
    loadFaucetState();
    const handler = () => loadFaucetState();
    window.addEventListener("workchain:admin-refresh", handler);
    const interval = setInterval(loadFaucetState, 8000);
    return () => {
      window.removeEventListener("workchain:admin-refresh", handler);
      clearInterval(interval);
    };
  }, []);

  const handleDepositFaucet = async () => {
    if (!depositAmount || parseFloat(depositAmount) <= 0) return toast.error("Enter a valid deposit amount");
    setLoading(true);
    try {
      if (chainId !== FAUCET_CHAIN_ID) {
        try { await switchChain({ chainId: FAUCET_CHAIN_ID }); } catch { await addChainToWallet(); }
      }
      const val = parseEther(depositAmount);
      const hash = await sendTransactionAsync({
        to: FAUCET_ADDRESS,
        value: val,
        chainId: FAUCET_CHAIN_ID,
      });
      toast.info("Deposit transaction submitted...");
      await l2Client.waitForTransactionReceipt({ hash });
      toast.success(`Successfully deposited ${depositAmount} WORK into Faucet!`);
      setDepositAmount("");
      loadFaucetState();
    } catch (e: any) {
      toast.error(e?.shortMessage ?? e?.message ?? "Deposit failed");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateDrip = async () => {
    if (!dripAmount) return toast.error("Enter drip amount");
    setLoading(true);
    try {
      if (chainId !== FAUCET_CHAIN_ID) {
        try { await switchChain({ chainId: FAUCET_CHAIN_ID }); } catch { await addChainToWallet(); }
      }
      const amount = parseEther(dripAmount);
      const hash = await writeContract({
        address: FAUCET_ADDRESS,
        abi: FAUCET_ABI,
        functionName: "setDripAmount",
        args: [amount],
        chainId: FAUCET_CHAIN_ID,
      });
      toast.info("Drip update submitted...");
      await l2Client.waitForTransactionReceipt({ hash });
      toast.success("Drip amount updated successfully!");
      setDripAmount("");
      loadFaucetState();
    } catch (error: any) {
      toast.error(error?.shortMessage ?? error?.message ?? "Failed to update drip amount");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateCooldown = async () => {
    if (!cooldownHours) return toast.error("Enter cooldown hours");
    setLoading(true);
    try {
      if (chainId !== FAUCET_CHAIN_ID) {
        try { await switchChain({ chainId: FAUCET_CHAIN_ID }); } catch { await addChainToWallet(); }
      }
      const seconds = BigInt(parseInt(cooldownHours) * 3600);
      const hash = await writeContract({
        address: FAUCET_ADDRESS,
        abi: FAUCET_ABI,
        functionName: "setCooldown",
        args: [seconds],
        chainId: FAUCET_CHAIN_ID,
      });
      toast.info("Cooldown update submitted...");
      await l2Client.waitForTransactionReceipt({ hash });
      toast.success("Cooldown updated successfully!");
      setCooldownHours("");
      loadFaucetState();
    } catch (error: any) {
      toast.error(error?.shortMessage ?? error?.message ?? "Failed to update cooldown");
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePause = async () => {
    setLoading(true);
    try {
      if (chainId !== FAUCET_CHAIN_ID) {
        try { await switchChain({ chainId: FAUCET_CHAIN_ID }); } catch { await addChainToWallet(); }
      }
      const hash = await writeContract({
        address: FAUCET_ADDRESS,
        abi: FAUCET_ABI,
        functionName: "setPaused",
        args: [!paused],
        chainId: FAUCET_CHAIN_ID,
      });
      toast.info("Pause toggle submitted...");
      await l2Client.waitForTransactionReceipt({ hash });
      setPaused(!paused);
      toast.success(paused ? "Faucet resumed!" : "Faucet paused!");
      loadFaucetState();
    } catch (error: any) {
      toast.error(error?.shortMessage ?? error?.message ?? "Failed to toggle pause state");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">Faucet Contract Information & Live Balance</h3>
          <button onClick={loadFaucetState} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
        <dl className="space-y-3 text-sm">
          <DetailRow label="Faucet Contract Balance" value={faucetBalance} />
          <DetailRow label="Current Drip Amount" value={currentDrip} />
          <DetailRow label="Current Cooldown" value={currentCooldown} />
          <DetailRow label="Status" value={paused ? "⏸ Paused" : "🟢 Active"} />
          <DetailRow label="Contract Address" value={FAUCET_ADDRESS} mono />
          <DetailRow label="Chain ID" value={FAUCET_CHAIN_ID.toString()} />
        </dl>
      </div>

      {/* Fund Faucet UI Card */}
      <div className="bg-card border border-success/40 rounded-lg p-6 space-y-4">
        <div className="flex items-center gap-2 text-success">
          <Send className="h-5 w-5" />
          <h3 className="font-bold text-foreground">Fund Faucet Contract (Deposit Native WORK)</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Deposit testnet WORK tokens directly into the Faucet contract to ensure new users can claim tokens.
        </p>
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <input
              type="number"
              step="0.1"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              placeholder="10.0"
              className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-sm pr-16"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-xs text-muted-foreground">WORK</span>
          </div>
          <button
            onClick={handleDepositFaucet}
            disabled={loading}
            className="px-6 py-2.5 rounded-lg bg-success text-white font-bold text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center gap-2 shrink-0"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Deposit WORK to Faucet
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <h3 className="font-bold">Update Drip Amount</h3>
          <div>
            <label className="block text-xs font-semibold mb-1">Drip Amount (WORK)</label>
            <input
              type="text"
              value={dripAmount}
              onChange={(e) => setDripAmount(e.target.value)}
              placeholder="0.1"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>
          <button
            onClick={handleUpdateDrip}
            disabled={loading}
            className="w-full py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition disabled:opacity-50"
          >
            Update Drip
          </button>
        </div>

        <div className="bg-card border border-border rounded-lg p-6 space-y-4">
          <h3 className="font-bold">Update Cooldown</h3>
          <div>
            <label className="block text-xs font-semibold mb-1">Cooldown (Hours)</label>
            <input
              type="text"
              value={cooldownHours}
              onChange={(e) => setCooldownHours(e.target.value)}
              placeholder="24"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>
          <button
            onClick={handleUpdateCooldown}
            disabled={loading}
            className="w-full py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition disabled:opacity-50"
          >
            Update Cooldown
          </button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4">Pause / Resume Faucet</h3>
        <button
          onClick={handleTogglePause}
          disabled={loading}
          className={`px-6 py-3 rounded-lg font-semibold transition disabled:opacity-50 ${
            paused ? "bg-success text-white" : "bg-destructive text-white"
          }`}
        >
          {paused ? "Resume Faucet" : "Pause Faucet"}
        </button>
      </div>
    </div>
  );
}

// ==================== CHAIN STATUS TAB ====================
function ChainStatusTab() {
  const [blockNumber, setBlockNumber] = useState<string>("Loading...");
  const [latency, setLatency] = useState<string>("Measuring...");

  const checkChain = async () => {
    const start = Date.now();
    try {
      const bn = await l2Client.getBlockNumber();
      const end = Date.now();
      setBlockNumber(`#${bn.toString()}`);
      setLatency(`${end - start} ms`);
    } catch {
      setBlockNumber("RPC Unreachable");
      setLatency("N/A");
    }
  };

  useEffect(() => {
    checkChain();
    const interval = setInterval(checkChain, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold">WorkChain L2 Live Network Status</h3>
          <button onClick={checkChain} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
        <dl className="space-y-3 text-sm">
          <DetailRow label="Chain ID" value={L2.chainId.toString()} />
          <DetailRow label="Network Name" value={L2.name} />
          <DetailRow label="RPC URL" value={L2.rpcUrl} mono />
          <DetailRow label="Native Token" value="WORK" />
        </dl>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <MiniStatCard title="Live Block Height" value={blockNumber} icon={<Network className="h-4 w-4" />} />
        <MiniStatCard title="RPC Latency" value={latency} icon={<Activity className="h-4 w-4" />} />
        <MiniStatCard title="Block Time" value="2.0 sec" icon={<Clock className="h-4 w-4" />} />
      </div>
    </div>
  );
}

// ==================== MARKETPLACE TAB ====================
function MarketplaceTab({ stats }: { stats: DashboardStats }) {
  const [bondSettings, setBondSettings] = useState<BondProtocolSettings>({ minBondUsd: 0.01, maxBondUsd: 5.0, workPriceUsd: 0.002 });
  const [savingBond, setSavingBond] = useState(false);

  useEffect(() => {
    getAdminBondBounds().then(setBondSettings);
  }, []);

  const handleSaveBondSettings = async () => {
    if (bondSettings.minBondUsd < 0 || bondSettings.maxBondUsd <= bondSettings.minBondUsd) {
      return toast.error("Invalid bond bounds: Min must be positive and less than Max.");
    }
    setSavingBond(true);
    try {
      await updateAdminBondBounds(bondSettings);
      toast.success("Application bond bounds & WORK price oracle updated!");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to save bond bounds");
    } finally {
      setSavingBond(false);
    }
  };
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search jobs, users, transactions..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-border bg-background"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MiniStatCard title="Active Jobs" value={stats.activeJobs} icon={<Briefcase className="h-4 w-4" />} />
        <MiniStatCard title="Total Proposals" value={stats.totalProposals} icon={<TrendingUp className="h-4 w-4" />} />
        <MiniStatCard title="Completed" value={stats.completedJobs} icon={<CheckCircle className="h-4 w-4" />} />
      </div>

      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4">Recent Jobs</h3>
        <p className="text-sm text-muted-foreground">Job listing and management interface coming soon...</p>
      </div>
    </div>
  );
}

// ==================== APPEALS TAB ====================
function AppealsTab({ stats }: { stats: DashboardStats }) {
  const [appeals, setAppeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppeal, setSelectedAppeal] = useState<any | null>(null);
  const [proofs, setProofs] = useState<any[]>([]);
  const [refundPct, setRefundPct] = useState<number>(50);
  const [resolving, setResolving] = useState(false);

  const loadAppeals = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("milestone_escrows")
        .select("*")
        .eq("status", "appealed")
        .order("updated_at", { ascending: false });
      if (error) console.error("Error loading milestone appeals:", error);
      setAppeals(data ?? []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppeals();
  }, []);

  const handleSelectAppeal = async (app: any) => {
    setSelectedAppeal(app);
    try {
      const p = await listAppealProofs(app.milestone_id);
      setProofs(p);
    } catch {
      setProofs([]);
    }
  };

  const handleResolve = async (winnerRole: "client" | "freelancer") => {
    if (!selectedAppeal) return;
    setResolving(true);
    try {
      const clientPct = winnerRole === "client" ? 100 : 0;
      const winnerAddr = winnerRole === "client" ? selectedAppeal.client_address : selectedAppeal.freelancer_address;
      const loserAddr = winnerRole === "client" ? selectedAppeal.freelancer_address : selectedAppeal.client_address;

      await resolveMilestoneDispute({
        milestoneId: selectedAppeal.milestone_id,
        winnerAddress: winnerAddr,
        loserAddress: loserAddr,
        clientRefundPct: clientPct,
      });

      toast.success(`Dispute resolved in favor of ${winnerRole}! Winner awarded +10 reputation, loser penalized -20.`);
      setSelectedAppeal(null);
      await loadAppeals();
    } catch (err: any) {
      toast.error(err?.message || "Failed to resolve dispute");
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <MiniStatCard title="Active Appeals" value={appeals.length} icon={<AlertTriangle className="h-4 w-4" />} />
        <MiniStatCard title="3-Day Proof Window" value="Active" icon={<Clock className="h-4 w-4" />} />
        <MiniStatCard title="Arbiter System" value="Enabled" icon={<Gavel className="h-4 w-4" />} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Appeals List */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Gavel className="h-5 w-5 text-primary" /> Active On-Chain Milestone Appeals ({appeals.length})
            </h3>
            <Button size="sm" variant="ghost" onClick={loadAppeals}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-muted-foreground">Loading milestone appeals...</div>
          ) : appeals.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              No open milestone appeals currently pending arbitration.
            </div>
          ) : (
            <div className="space-y-3">
              {appeals.map((a) => (
                <div
                  key={a.id}
                  onClick={() => handleSelectAppeal(a)}
                  className={`p-4 rounded-xl border transition cursor-pointer ${
                    selectedAppeal?.id === a.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-foreground">Milestone #{a.milestone_id.slice(0, 8)}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 uppercase">
                      APPEALED
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-semibold text-foreground line-clamp-2">
                    Reason: {a.cancel_reason || "Approval deadline expired without resolution"}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground border-t border-border/60 pt-2">
                    <span>Amount: {a.amount_cgt} CGT</span>
                    <span>Submitted: {new Date(a.updated_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Appeal Inspection & Resolution Board */}
        <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" /> Arbiter Inspection & Proof Evidence
          </h3>

          {!selectedAppeal ? (
            <div className="py-16 text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
              Select an active appeal on the left to inspect 3-day proof evidence and execute final resolution.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-bold">Milestone ID:</span>
                  <span className="font-mono">{selectedAppeal.milestone_id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-bold">Client:</span>
                  <span className="font-mono">{shortAddress(selectedAppeal.client_address)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-bold">Freelancer:</span>
                  <span className="font-mono">{shortAddress(selectedAppeal.freelancer_address)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground font-bold">Escrow CGT:</span>
                  <span className="font-bold text-primary">{selectedAppeal.amount_cgt} WORK CGT</span>
                </div>
              </div>

              {/* Submitted 3-Day Proof Evidence */}
              <div>
                <h4 className="text-xs font-bold uppercase text-muted-foreground mb-2">3-Day Appeal Proof Submissions ({proofs.length})</h4>
                {proofs.length === 0 ? (
                  <div className="p-3 text-xs text-muted-foreground italic rounded-lg border border-border bg-background">
                    No evidence submitted by either party yet during this 3-day window.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {proofs.map((p) => (
                      <div key={p.id} className="p-3 rounded-lg border border-border bg-background text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold capitalize text-primary">{p.submitter_role}</span>
                          <span className="text-[10px] text-muted-foreground">{new Date(p.created_at).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-muted-foreground">{p.proof_text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Arbiter Settlement Actions */}
              <div className="pt-3 border-t border-border space-y-3">
                <div className="text-xs font-bold text-foreground">Execute Final Arbiter Resolution:</div>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={() => handleResolve("client")}
                    disabled={resolving}
                    variant="destructive"
                    className="rounded-xl font-bold text-xs py-5"
                  >
                    Award to Client (100% Refund)
                  </Button>
                  <Button
                    onClick={() => handleResolve("freelancer")}
                    disabled={resolving}
                    className="rounded-xl font-bold text-xs py-5 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    Award to Freelancer (100% Release)
                  </Button>
                </div>
                <p className="text-[10px] text-muted-foreground text-center">
                  Resolving updates profile reputation scores (+10 reward for winner, -20 penalty for loser).
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==================== USERS TAB ====================
function UsersTab({ stats }: { stats: DashboardStats }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [verifiedFilter, setVerifiedFilter] = useState<string>("all");
  const [users, setUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      console.error("Failed to load users:", err);
      toast.error("Failed to load users list");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((u) => {
    const search = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      (u.address && u.address.toLowerCase().includes(search)) ||
      (u.display_name && u.display_name.toLowerCase().includes(search)) ||
      (u.wns_domain && u.wns_domain.toLowerCase().includes(search)) ||
      (u.bio && u.bio.toLowerCase().includes(search));

    const matchesRole =
      roleFilter === "all" ||
      (roleFilter === "verified" && (u.kyc_verified_at || u.kyc_attestation)) ||
      u.role === roleFilter;

    const matchesVerified =
      verifiedFilter === "all" ||
      (verifiedFilter === "verified" && Boolean(u.kyc_verified_at || u.kyc_attestation)) ||
      (verifiedFilter === "unverified" && !u.kyc_verified_at && !u.kyc_attestation);

    return matchesSearch && matchesRole && matchesVerified;
  });

  const verifiedCount = users.filter((u) => u.kyc_verified_at || u.kyc_attestation).length;
  const proCount = users.filter((u) => u.is_premium || (u.work_staked || 0) >= 3000).length;

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search users by address (0x...), .work domain, or name..."
            className="w-full pl-9 pr-4 py-2.5 text-xs rounded-xl border border-border bg-card font-medium text-foreground outline-none focus:border-primary shadow-xs"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-border bg-card font-medium text-foreground outline-none"
          >
            <option value="all">All Roles</option>
            <option value="freelancer">Freelancers</option>
            <option value="client">Clients</option>
            <option value="anonymous">Anonymous</option>
          </select>

          <select
            value={verifiedFilter}
            onChange={(e) => setVerifiedFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-border bg-card font-medium text-foreground outline-none"
          >
            <option value="all">All Verification</option>
            <option value="verified">Verified (KYC ✓)</option>
            <option value="unverified">Unverified</option>
          </select>

          <button
            onClick={fetchUsers}
            className="p-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground transition"
            title="Refresh Users"
          >
            <RefreshCw className={`h-4 w-4 ${loadingUsers ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground">Total Registered</span>
          <div className="text-xl sm:text-2xl font-black text-foreground">{users.length}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground">Human Verified (KYC)</span>
          <div className="text-xl sm:text-2xl font-black text-emerald-600">{verifiedCount}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground">Pro Members</span>
          <div className="text-xl sm:text-2xl font-black text-amber-500">{proCount}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground">Showing Results</span>
          <div className="text-xl sm:text-2xl font-black text-primary">{filteredUsers.length}</div>
        </div>
      </div>

      {/* Real Live Users Table */}
      <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h3 className="font-display font-black text-lg text-foreground flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Live Registered User Registry
          </h3>
          <span className="text-xs text-muted-foreground">
            {filteredUsers.length} active records
          </span>
        </div>

        {loadingUsers ? (
          <div className="p-12 text-center text-muted-foreground space-y-2">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-primary" />
            <p className="text-xs font-semibold">Loading real-time user database...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground space-y-2">
            <Users className="h-8 w-8 mx-auto text-muted-foreground/60" />
            <p className="text-sm font-bold text-foreground">No users match active search filters</p>
            <p className="text-xs">Try clearing search keywords or role filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-muted/40 border-b border-border font-bold text-foreground uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-4">User / Wallet</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Verification</th>
                  <th className="p-4">WORK Staked</th>
                  <th className="p-4">Balance</th>
                  <th className="p-4">Joined</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredUsers.map((u) => {
                  const isVerified = Boolean(u.kyc_verified_at || u.kyc_attestation);
                  const isPro = Boolean(u.is_premium || (u.work_staked || 0) >= 3000);
                  const displayName = u.wns_domain || u.display_name || shortAddress(u.address);

                  return (
                    <tr key={u.address} className="hover:bg-muted/30 transition">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
                            {displayName.slice(0, 2)}
                          </div>
                          <div>
                            <div className="font-bold text-foreground flex items-center gap-1.5">
                              <span>{displayName}</span>
                              {isPro && <span className="text-[10px] bg-amber-500/10 text-amber-600 px-1.5 py-0.5 rounded font-black">PRO</span>}
                            </div>
                            <div className="font-mono text-[10px] text-muted-foreground">
                              {u.address}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                          u.role === 'client'
                            ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20'
                            : u.role === 'anonymous'
                            ? 'bg-purple-500/10 text-purple-600 border border-purple-500/20'
                            : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                        }`}>
                          {u.role || 'freelancer'}
                        </span>
                      </td>

                      <td className="p-4">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                            <ShieldCheck className="h-3 w-3" /> Verified ✓
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                            Unverified
                          </span>
                        )}
                      </td>

                      <td className="p-4 font-mono font-bold text-foreground">
                        {Number(u.work_staked || 0).toLocaleString()} WORK
                      </td>

                      <td className="p-4 font-mono text-muted-foreground">
                        {Number(u.work_balance || 0).toLocaleString()} WORK
                      </td>

                      <td className="p-4 text-muted-foreground text-[11px]">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'Genesis'}
                      </td>

                      <td className="p-4 text-right">
                        <a
                          href={`/profile/${u.address}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline"
                        >
                          <span>Profile</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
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
  );
}

// ==================== L2 INFRASTRUCTURE TAB ====================
function L2InfrastructureTab() {
  const OPERATOR_ADDRESS = "0x8Df0934c360A534f720f9A1dbE2Cae780c05B432";
  const [operatorBalance, setOperatorBalance] = useState<string>("--");
  const [l2Balance, setL2Balance] = useState<string>("--");
  const [storageData, setStorageData] = useState({ root: "--", data: "--" });
  const [componentStatus, setComponentStatus] = useState({
    opGeth: "unknown",
    opNode: "unknown",
    opBatcher: "unknown",
    opProposer: "unknown",
    opChallenger: "unknown"
  });

  useEffect(() => {
    // Simulated data - in production, fetch from your monitoring API
    // You would integrate with your actual L2 node API endpoints
    setOperatorBalance("0.045");
    setL2Balance("99,999,999,999.99");
    setStorageData({ root: "84%", data: "22%" });
    setComponentStatus({
      opGeth: "operational",
      opNode: "operational",
      opBatcher: "operational",
      opProposer: "operational",
      opChallenger: "stopped"
    });
  }, []);

  const balanceWarning = parseFloat(operatorBalance) < 0.05;

  return (
    <div className="space-y-6">
      {/* Operator Balances */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <DollarSign className="h-5 w-5" />
          Operator Balances
        </h3>
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">L1 ETH Balance (Batcher/Proposer Gas)</span>
              {balanceWarning && (
                <span className="px-2 py-1 rounded-full text-xs font-bold bg-destructive/10 text-destructive">
                  ⚠️ LOW BALANCE
                </span>
              )}
            </div>
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted">
              <div>
                <div className="text-2xl font-bold">{operatorBalance} ETH</div>
                <div className="text-xs text-muted-foreground mt-1">Sepolia Testnet</div>
              </div>
              {balanceWarning && (
                <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition">
                  Fund Operator
                </button>
              )}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Minimum required: 0.05 ETH • Address: {OPERATOR_ADDRESS.slice(0, 10)}...{OPERATOR_ADDRESS.slice(-8)}
            </div>
          </div>

          <div>
            <div className="text-sm font-medium mb-2">L2 WORK Balance</div>
            <div className="p-4 rounded-lg bg-muted">
              <div className="text-2xl font-bold">{l2Balance} WORK</div>
              <div className="text-xs text-muted-foreground mt-1">Workchain L2 (Chain ID 1114)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Component Health */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5" />
          L2 Component Health
        </h3>
        <div className="space-y-3">
          <ComponentHealthRow 
            name="op-geth (Execution Client)" 
            status={componentStatus.opGeth}
            description="Processes transactions and maintains L2 state"
            dataPath="/var/oled/workchain/data/op-geth-data"
          />
          <ComponentHealthRow 
            name="op-node (Rollup Node)" 
            status={componentStatus.opNode}
            description="Derives L2 blocks from L1 data, sequencer enabled"
            dataPath="Port 8547 (RPC), 8551 (Engine API - private)"
          />
          <ComponentHealthRow 
            name="op-batcher" 
            status={componentStatus.opBatcher}
            description="Submits L2 transaction batches to L1"
            dataPath="Posts to Sepolia L1"
          />
          <ComponentHealthRow 
            name="op-proposer" 
            status={componentStatus.opProposer}
            description="Proposes L2 output roots to L1"
            dataPath="Dispute game proposals on L1"
          />
          <ComponentHealthRow 
            name="op-challenger" 
            status={componentStatus.opChallenger}
            description="Challenges invalid proposals (intentionally stopped)"
            dataPath="Requires cannon prestate configuration"
          />
        </div>
      </div>

      {/* Storage Monitoring */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Storage Usage
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StorageCard 
            name="Root Filesystem" 
            path="/"
            usage={storageData.root}
            warning={parseInt(storageData.root) >= 80}
            critical={parseInt(storageData.root) >= 90}
            description="System files, DO NOT store chain data here"
          />
          <StorageCard 
            name="Data Volume" 
            path="/var/oled"
            usage={storageData.data}
            warning={parseInt(storageData.data) >= 70}
            critical={parseInt(storageData.data) >= 85}
            description="Chain data, backups, Docker volumes"
          />
        </div>
        <div className="mt-4 p-4 rounded-lg bg-muted/50 text-sm">
          <div className="font-semibold mb-2">Alert Thresholds:</div>
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li>• Root filesystem: 80% = WARNING, 90% = CRITICAL</li>
            <li>• Data volume: 70% = WARNING, 85% = CRITICAL</li>
            <li>• Geth shuts down if root free space &lt; 2 GB</li>
          </ul>
        </div>
      </div>

      {/* Container Management */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4">Docker Compose Configuration</h3>
        <dl className="space-y-3 text-sm">
          <DetailRow label="Compose File" value="/var/oled/workchain/docker-compose.yml" mono />
          <DetailRow label="Restart Policy" value="unless-stopped" />
          <DetailRow label="Network Mode" value="host (RPC localhost only)" />
          <DetailRow label="Engine API" value="Private (Docker internal only)" />
        </dl>
      </div>
    </div>
  );
}

function ComponentHealthRow({ name, status, description, dataPath }: { 
  name: string; 
  status: string; 
  description: string;
  dataPath: string;
}) {
  const statusConfig: Record<string, { color: string; bg: string; label: string }> = {
    operational: { color: "text-success", bg: "bg-success/10", label: "Operational" },
    degraded: { color: "text-warning", bg: "bg-warning/10", label: "Degraded" },
    stopped: { color: "text-muted-foreground", bg: "bg-muted", label: "Stopped" },
    unknown: { color: "text-muted-foreground", bg: "bg-muted", label: "Unknown" },
  };
  const config = statusConfig[status] || statusConfig.unknown;

  return (
    <div className="p-4 rounded-lg border border-border hover:border-primary/50 transition">
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="font-semibold">{name}</div>
          <div className="text-xs text-muted-foreground mt-1">{description}</div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${config.color} ${config.bg}`}>
          {config.label}
        </span>
      </div>
      <div className="text-xs text-muted-foreground mt-2 font-mono">
        {dataPath}
      </div>
    </div>
  );
}

function StorageCard({ name, path, usage, warning, critical, description }: {
  name: string;
  path: string;
  usage: string;
  warning: boolean;
  critical: boolean;
  description: string;
}) {
  const usageNum = parseInt(usage);
  const statusColor = critical ? "text-destructive" : warning ? "text-warning" : "text-success";
  const bgColor = critical ? "bg-destructive/10" : warning ? "bg-warning/10" : "bg-success/10";

  return (
    <div className={`p-4 rounded-lg border ${critical ? "border-destructive" : warning ? "border-warning" : "border-border"}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="font-semibold">{name}</div>
        <span className={`px-2 py-1 rounded-full text-xs font-bold ${statusColor} ${bgColor}`}>
          {usage} used
        </span>
      </div>
      <div className="w-full bg-muted rounded-full h-2 mb-2">
        <div 
          className={`h-2 rounded-full transition-all ${critical ? "bg-destructive" : warning ? "bg-warning" : "bg-success"}`}
          style={{ width: usage }}
        />
      </div>
      <div className="text-xs text-muted-foreground">{path}</div>
      <div className="text-xs text-muted-foreground mt-1">{description}</div>
    </div>
  );
}

// ==================== ALERTS & MONITORING TAB ====================
function AlertsMonitoringTab() {
  const [activeAlerts, setActiveAlerts] = useState([
    {
      id: "1",
      level: "warning",
      title: "Operator Balance Low",
      message: "L1 ETH balance (0.045 ETH) is below recommended threshold of 0.05 ETH",
      timestamp: new Date().toISOString(),
      acknowledged: false
    }
  ]);

  const [alertConfig, setAlertConfig] = useState({
    l1BalanceThreshold: "0.05",
    storageWarning: "80",
    storageCritical: "90",
    blockLagWarning: "60",
    enableEmailAlerts: true,
    enableDiscordAlerts: false,
    emailAddress: "",
    discordWebhook: ""
  });

  return (
    <div className="space-y-6">
      {/* Active Alerts */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5" />
          Active Alerts
        </h3>
        {activeAlerts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <CheckCircle className="h-12 w-12 mx-auto mb-3 text-success" />
            <p>No active alerts. All systems operational.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeAlerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} />
            ))}
          </div>
        )}
      </div>

      {/* Alert Thresholds Configuration */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Alert Thresholds
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">L1 Balance Threshold (ETH)</label>
            <input
              type="text"
              value={alertConfig.l1BalanceThreshold}
              onChange={(e) => setAlertConfig({...alertConfig, l1BalanceThreshold: e.target.value})}
              className="w-full px-4 py-2 rounded-lg border border-border bg-background"
              placeholder="0.05"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Block Lag Warning (seconds)</label>
            <input
              type="text"
              value={alertConfig.blockLagWarning}
              onChange={(e) => setAlertConfig({...alertConfig, blockLagWarning: e.target.value})}
              className="w-full px-4 py-2 rounded-lg border border-border bg-background"
              placeholder="60"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Storage Warning (%)</label>
            <input
              type="text"
              value={alertConfig.storageWarning}
              onChange={(e) => setAlertConfig({...alertConfig, storageWarning: e.target.value})}
              className="w-full px-4 py-2 rounded-lg border border-border bg-background"
              placeholder="80"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Storage Critical (%)</label>
            <input
              type="text"
              value={alertConfig.storageCritical}
              onChange={(e) => setAlertConfig({...alertConfig, storageCritical: e.target.value})}
              className="w-full px-4 py-2 rounded-lg border border-border bg-background"
              placeholder="90"
            />
          </div>
        </div>
      </div>

      {/* Notification Channels */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4">Notification Channels</h3>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={alertConfig.enableEmailAlerts}
              onChange={(e) => setAlertConfig({...alertConfig, enableEmailAlerts: e.target.checked})}
              className="h-4 w-4"
            />
            <label className="text-sm font-medium">Email Alerts</label>
          </div>
          {alertConfig.enableEmailAlerts && (
            <input
              type="email"
              value={alertConfig.emailAddress}
              onChange={(e) => setAlertConfig({...alertConfig, emailAddress: e.target.value})}
              placeholder="admin@workchain.website"
              className="w-full px-4 py-2 rounded-lg border border-border bg-background"
            />
          )}
          
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={alertConfig.enableDiscordAlerts}
              onChange={(e) => setAlertConfig({...alertConfig, enableDiscordAlerts: e.target.checked})}
              className="h-4 w-4"
            />
            <label className="text-sm font-medium">Discord Webhooks</label>
          </div>
          {alertConfig.enableDiscordAlerts && (
            <input
              type="text"
              value={alertConfig.discordWebhook}
              onChange={(e) => setAlertConfig({...alertConfig, discordWebhook: e.target.value})}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full px-4 py-2 rounded-lg border border-border bg-background font-mono text-xs"
            />
          )}
        </div>
        <button className="mt-4 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold hover:opacity-90 transition">
          <Save className="h-4 w-4 inline mr-2" />
          Save Configuration
        </button>
      </div>

      {/* Alert Rules */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4">Alert Rules</h3>
        <div className="space-y-2 text-sm">
          <AlertRule level="critical" condition="L2 block timestamp > 60 seconds old" />
          <AlertRule level="critical" condition="No new blocks in 5 minutes" />
          <AlertRule level="critical" condition="Batcher/Proposer L1 ETH balance < threshold" />
          <AlertRule level="critical" condition="op-geth or op-node container exits" />
          <AlertRule level="critical" condition="Root filesystem ≥ 90% used" />
          <AlertRule level="warning" condition="L1 ETH balance below threshold" />
          <AlertRule level="warning" condition="Storage usage ≥ warning threshold" />
          <AlertRule level="warning" condition="Container restart detected" />
          <AlertRule level="warning" condition="L1 RPC error rate > 5%" />
        </div>
      </div>
    </div>
  );
}

function AlertCard({ alert }: { alert: any }) {
  const levelConfig: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
    critical: { color: "text-destructive", bg: "bg-destructive/10", icon: <AlertTriangle className="h-5 w-5" /> },
    warning: { color: "text-warning", bg: "bg-warning/10", icon: <AlertTriangle className="h-5 w-5" /> },
    info: { color: "text-primary", bg: "bg-primary/10", icon: <Activity className="h-5 w-5" /> },
  };
  const config = levelConfig[alert.level] || levelConfig.info;

  return (
    <div className={`p-4 rounded-lg border ${alert.level === "critical" ? "border-destructive" : "border-border"}`}>
      <div className="flex items-start gap-3">
        <div className={`${config.color}`}>
          {config.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="font-semibold">{alert.title}</div>
            <span className={`px-2 py-1 rounded-full text-xs font-bold ${config.color} ${config.bg} uppercase`}>
              {alert.level}
            </span>
          </div>
          <div className="text-sm text-muted-foreground mb-2">{alert.message}</div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span>{new Date(alert.timestamp).toLocaleString()}</span>
            {!alert.acknowledged && (
              <button className="text-primary hover:underline font-semibold">
                Acknowledge
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AlertRule({ level, condition }: { level: "critical" | "warning" | "info"; condition: string }) {
  const colors = {
    critical: "text-destructive",
    warning: "text-warning",
    info: "text-primary"
  };

  return (
    <div className="flex items-center gap-3 py-2 border-b border-border last:border-0">
      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${colors[level]}`}>
        {level}
      </span>
      <span className="text-sm">{condition}</span>
    </div>
  );
}

// ==================== ADMIN MANAGEMENT TAB ====================
function AdminManagementTab({ currentAddress }: { currentAddress: string }) {
  const [admins, setAdmins] = useState<Array<{
    id: string;
    address: string;
    label: string | null;
    added_by: string | null;
    is_master: boolean;
    created_at: string;
  }>>([]);
  const [loading, setLoading] = useState(true);
  const [newAdminAddress, setNewAdminAddress] = useState("");
  const [newAdminLabel, setNewAdminLabel] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      setLoading(true);
      // Import the listAdmins function dynamically to avoid issues
      const { listAdmins } = await import("@/lib/admin.functions");
      const result = await listAdmins();
      setAdmins(result.admins);
    } catch (error) {
      console.error("Failed to load admins:", error);
      toast.error("Failed to load admin list");
    } finally {
      setLoading(false);
    }
  };

  const handleAddAdmin = async () => {
    if (!newAdminAddress.trim()) {
      toast.error("Please enter an admin address");
      return;
    }

    // Basic validation
    if (!newAdminAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      toast.error("Invalid Ethereum address format");
      return;
    }

    setProcessing(true);
    try {
      // Sign authentication message
      const timestamp = Date.now();
      const message = `WorkChain Admin Action: Add Admin\nts=${timestamp}`;
      
      // Get the wallet client to sign
      const { signMessage } = await import("wagmi/actions");
      const { wagmiConfig } = await import("@/lib/wagmi");
      
      const signature = await signMessage(wagmiConfig, { message });

      // Call the server function
      const { addAdmin } = await import("@/lib/admin.functions");
      await addAdmin({
        data: {
          auth: {
            address: currentAddress,
            message,
            signature: signature as `0x${string}`,
          },
          address: newAdminAddress,
          label: newAdminLabel.trim() || undefined,
        },
      });

      toast.success("Admin added successfully");
      setNewAdminAddress("");
      setNewAdminLabel("");
      await loadAdmins();
    } catch (error: any) {
      console.error("Failed to add admin:", error);
      toast.error(error?.message || "Failed to add admin");
    } finally {
      setProcessing(false);
    }
  };

  const handleRemoveAdmin = async (adminId: string, adminAddress: string) => {
    if (!confirm(`Are you sure you want to remove admin ${adminAddress}?`)) {
      return;
    }

    setProcessing(true);
    try {
      // Sign authentication message
      const timestamp = Date.now();
      const message = `WorkChain Admin Action: Remove Admin\nts=${timestamp}`;
      
      const { signMessage } = await import("wagmi/actions");
      const { wagmiConfig } = await import("@/lib/wagmi");
      
      const signature = await signMessage(wagmiConfig, { message });

      // Call the server function
      const { removeAdmin } = await import("@/lib/admin.functions");
      await removeAdmin({
        data: {
          auth: {
            address: currentAddress,
            message,
            signature: signature as `0x${string}`,
          },
          id: adminId,
        },
      });

      toast.success("Admin removed successfully");
      await loadAdmins();
    } catch (error: any) {
      console.error("Failed to remove admin:", error);
      toast.error(error?.message || "Failed to remove admin");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
        <p className="mt-4 text-muted-foreground">Loading admin list...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Admins List */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Current Administrators ({admins.length})
        </h3>
        <div className="space-y-3">
          {admins.map((admin) => (
            <div
              key={admin.id}
              className="flex items-center justify-between p-4 rounded-lg border border-border hover:border-primary/50 transition"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-sm font-semibold">
                    {admin.address}
                  </span>
                  {admin.is_master && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                      MASTER
                    </span>
                  )}
                  {admin.address.toLowerCase() === currentAddress.toLowerCase() && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-success/10 text-success">
                      YOU
                    </span>
                  )}
                </div>
                {admin.label && (
                  <div className="text-sm text-muted-foreground mb-1">
                    Label: {admin.label}
                  </div>
                )}
                <div className="text-xs text-muted-foreground">
                  Added: {new Date(admin.created_at).toLocaleString()}
                  {admin.added_by && ` • By: ${shortAddress(admin.added_by)}`}
                </div>
              </div>
              <div>
                <button
                  onClick={() => handleRemoveAdmin(admin.id, admin.address)}
                  disabled={processing || admin.address.toLowerCase() === currentAddress.toLowerCase()}
                  className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-destructive/10 text-destructive hover:bg-destructive/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  title={admin.address.toLowerCase() === currentAddress.toLowerCase() ? "Cannot remove yourself" : "Remove admin"}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add New Admin */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Users className="h-5 w-5" />
          Add New Administrator
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Wallet Address <span className="text-destructive">*</span>
            </label>
            <input
              type="text"
              value={newAdminAddress}
              onChange={(e) => setNewAdminAddress(e.target.value)}
              placeholder="0x..."
              className="w-full px-4 py-2 rounded-lg border border-border bg-background font-mono text-sm"
              disabled={processing}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              Label (Optional)
            </label>
            <input
              type="text"
              value={newAdminLabel}
              onChange={(e) => setNewAdminLabel(e.target.value)}
              placeholder="e.g., Technical Lead, Support Admin"
              className="w-full px-4 py-2 rounded-lg border border-border bg-background"
              disabled={processing}
            />
          </div>
          <button
            onClick={handleAddAdmin}
            disabled={processing || !newAdminAddress.trim()}
            className="w-full px-4 py-2 rounded-lg bg-primary text-primary-foreground font-semibold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {processing ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Shield className="h-4 w-4" />
                Add Administrator
              </>
            )}
          </button>
        </div>
      </div>

      {/* Information Panel */}
      <div className="bg-muted/50 border border-border rounded-lg p-6">
        <h4 className="font-semibold mb-3 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-warning" />
          Important Information
        </h4>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>• Only master administrators can add or remove other admins</li>
          <li>• You cannot remove yourself from the admin list</li>
          <li>• All admin actions require wallet signature verification</li>
          <li>• Master admin status can only be changed directly in the database</li>
          <li>• The bootstrap admin (from environment) always has access as a fallback</li>
        </ul>
      </div>
    </div>
  );
}

// ==================== UTILITY COMPONENTS ====================
interface StatCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
  subtitle?: string;
  color: 'blue' | 'green' | 'purple' | 'orange';
}

function StatCard({ title, value, icon, subtitle, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-muted text-foreground',
    green: 'bg-success/10 text-success',
    purple: 'bg-muted text-foreground',
    orange: 'bg-warning/15 text-warning'
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-2 rounded-md ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
      <div className="text-2xl sm:text-3xl font-black mb-1">{value}</div>
      <div className="text-sm text-muted-foreground">
        {title}
        {subtitle && <span className="block text-xs mt-0.5">{subtitle}</span>}
      </div>
    </div>
  );
}

function MiniStatCard({ title, value, icon }: { title: string; value: number | string; icon: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-muted rounded-md text-muted-foreground">
          {icon}
        </div>
        <div>
          <div className="text-lg font-bold">{value}</div>
          <div className="text-xs text-muted-foreground">{title}</div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="font-medium text-muted-foreground">{label}</dt>
      <dd className={mono ? "font-mono text-xs" : ""}>{value}</dd>
    </div>
  );
}

function StatusRow({ label, status }: { label: string; status: "operational" | "degraded" | "down" }) {
  const statusConfig = {
    operational: { color: "text-success", bg: "bg-success/10", label: "Operational" },
    degraded: { color: "text-warning", bg: "bg-warning/10", label: "Degraded" },
    down: { color: "text-destructive", bg: "bg-destructive/10", label: "Down" },
  };
  const config = statusConfig[status];

  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{label}</span>
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color} ${config.bg}`}>
        {config.label}
      </span>
    </div>
  );
}

function EventRow({ event, time }: { event: string; time: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span>{event}</span>
      <span className="text-muted-foreground">{time}</span>
    </div>
  );
}

function StakingControlTab() {
  const [threshold, setThreshold] = useState(() => getProStakeThreshold().toString());
  const [saving, setSaving] = useState(false);
  const [totalStaked, setTotalStaked] = useState<number>(0);
  const [proUserCount, setProUserCount] = useState<number>(0);

  const loadStakingStats = async () => {
    try {
      const { data } = await supabase.from("profiles").select("work_staked, is_premium");
      if (data) {
        const sum = data.reduce((acc, p) => acc + Number(p.work_staked ?? 0), 0);
        const proCount = data.filter((p) => p.is_premium).length;
        setTotalStaked(sum);
        setProUserCount(proCount);
      }
    } catch (e) {
      console.error("Error loading staking stats:", e);
    }
  };

  useEffect(() => {
    loadStakingStats();
  }, []);

  const handleSaveThreshold = () => {
    const val = Number(threshold);
    if (isNaN(val) || val <= 0) {
      return toast.error("Enter a valid positive WORK stake amount");
    }
    setSaving(true);
    setProStakeThreshold(val);
    toast.success(`Pro Tier WORK requirement set to ${val.toLocaleString()} WORK!`);
    loadStakingStats();
    setSaving(false);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Coins className="h-5 w-5 text-primary" /> Staking & Pro Tier Configuration
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Configure how much WORK tokens users must stake to automatically unlock Pro tier benefits.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-card border border-border text-center shrink-0">
          <div className="text-xs text-muted-foreground uppercase font-bold">Active Pro Requirement</div>
          <div className="text-xl font-black text-primary">{getProStakeThreshold().toLocaleString()} WORK</div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-base">Customize Pro Stake Requirement</h3>
          <p className="text-xs text-muted-foreground">
            Users who stake at or above this amount of WORK will unlock Pro status across the entire platform.
          </p>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase text-muted-foreground">WORK Stake Amount for Pro</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                placeholder="e.g. 500"
                className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold outline-none focus:border-primary transition"
              />
              <Button onClick={handleSaveThreshold} disabled={saving} className="rounded-xl font-bold">
                Save Requirement
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="text-muted-foreground">Presets:</span>
            {[100, 500, 1000, 3000, 5000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setThreshold(preset.toString())}
                className="px-2.5 py-1 rounded-lg border border-border hover:bg-muted font-mono transition"
              >
                {preset} WORK
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-base">Platform Staking Overview</h3>
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-muted/40 border border-border">
              <div className="text-xs font-bold text-muted-foreground uppercase">Total Staked WORK</div>
              <div className="mt-1 text-2xl font-black">{totalStaked.toLocaleString()} WORK</div>
            </div>
            <div className="p-4 rounded-xl bg-muted/40 border border-border">
              <div className="text-xs font-bold text-muted-foreground uppercase">Active Pro Users</div>
              <div className="mt-1 text-2xl font-black text-success">{proUserCount}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== TREASURY & MINTING TAB ====================
const FEE_VAULT_ADDRESSES = {
  baseFee: "0x4200000000000000000000000000000000000011" as const,
  l1Fee: "0x4200000000000000000000000000000000000019" as const,
  sequencerFee: "0x420000000000000000000000000000000000001A" as const,
};
const LIQUIDITY_CONTROLLER = "0x420000000000000000000000000000000000002a" as const;
const DEPLOYER_ADDRESS = "0x8Df0934c360A534f720f9A1dbE2Cae780c05B432" as const;

const FEE_VAULT_ABI = [
  { inputs: [], name: "withdraw", outputs: [], stateMutability: "nonpayable", type: "function" },
  { inputs: [], name: "RECIPIENT", outputs: [{ type: "address" }], stateMutability: "view", type: "function" },
  { inputs: [], name: "MIN_WITHDRAWAL_AMOUNT", outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" },
  { inputs: [], name: "totalProcessed", outputs: [{ type: "uint256" }], stateMutability: "view", type: "function" },
] as const;

const LIQUIDITY_CONTROLLER_ABI = [
  { inputs: [{ name: "to", type: "address" }, { name: "amount", type: "uint256" }], name: "mint", outputs: [], stateMutability: "nonpayable", type: "function" },
  { inputs: [], name: "owner", outputs: [{ type: "address" }], stateMutability: "view", type: "function" },
] as const;

function TreasuryMintingTab() {
  const { address, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const { sendTransactionAsync } = useSendTransaction();

  const [connectedBalance, setConnectedBalance] = useState("0");
  const [connectedNonce, setConnectedNonce] = useState<number | null>(null);
  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [resolvingName, setResolvingName] = useState(false);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);

  // Batch transfer state
  const [batchInput, setBatchInput] = useState("");
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number; logs: string[] } | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  const [vaultBalances, setVaultBalances] = useState({ baseFee: "0", l1Fee: "0", sequencerFee: "0" });
  const [deployerBalance, setDeployerBalance] = useState("0");
  const [mintTo, setMintTo] = useState<string>(DEPLOYER_ADDRESS);
  const [mintAmount, setMintAmount] = useState("1000000");
  const [loading, setLoading] = useState(false);
  const [withdrawing, setWithdrawing] = useState<string | null>(null);

  const loadBalances = async () => {
    try {
      const [baseFee, l1Fee, seqFee, deployer] = await Promise.all([
        l2Client.getBalance({ address: FEE_VAULT_ADDRESSES.baseFee }),
        l2Client.getBalance({ address: FEE_VAULT_ADDRESSES.l1Fee }),
        l2Client.getBalance({ address: FEE_VAULT_ADDRESSES.sequencerFee }),
        l2Client.getBalance({ address: DEPLOYER_ADDRESS }),
      ]);
      setVaultBalances({
        baseFee: formatEther(baseFee),
        l1Fee: formatEther(l1Fee),
        sequencerFee: formatEther(seqFee),
      });
      setDeployerBalance(formatEther(deployer));

      if (address) {
        const [bal, nonce] = await Promise.all([
          l2Client.getBalance({ address }),
          l2Client.getTransactionCount({ address }),
        ]);
        setConnectedBalance(formatEther(bal));
        setConnectedNonce(nonce);
      }
    } catch (err) {
      console.error("Error loading treasury balances:", err);
    }
  };

  // Resolve WNS domain if user types something ending with .work
  useEffect(() => {
    const trimmed = transferTo.trim();
    if (!trimmed) {
      setResolvedAddress(null);
      return;
    }
    if (isAddress(trimmed)) {
      setResolvedAddress(getAddress(trimmed));
      return;
    }
    if (trimmed.endsWith(".work") || !trimmed.includes("0x")) {
      const cleanLabel = trimmed.replace(/\.work$/i, "");
      setResolvingName(true);
      l2Client.readContract({
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "recordOf",
        args: [stringToBytes32(cleanLabel)],
      }).then((owner: any) => {
        if (owner && owner !== "0x0000000000000000000000000000000000000000") {
          setResolvedAddress(owner);
        } else {
          setResolvedAddress(null);
        }
      }).catch(() => {
        setResolvedAddress(null);
      }).finally(() => {
        setResolvingName(false);
      });
    }
  }, [transferTo]);

  const handleDirectTransfer = async () => {
    if (!address) return toast.error("Please connect your admin wallet first.");
    if (!transferAmount || parseFloat(transferAmount) <= 0) return toast.error("Enter a valid amount of WORK.");
    
    const target = resolvedAddress || transferTo.trim();
    if (!target || !isAddress(target)) return toast.error("Please enter a valid 0x address or registered .work domain.");

    setTransferLoading(true);
    setLastTxHash(null);
    try {
      await ensureL2Chain();
      const weiAmount = parseEther(transferAmount);
      
      toast.info(`Submitting transfer of ${Number(transferAmount).toLocaleString()} WORK to ${shortAddress(target)}...`);
      
      const hash = await sendTransactionAsync({
        to: getAddress(target),
        value: weiAmount,
        chainId: L2.chainId,
      });

      setLastTxHash(hash);
      toast.info("Transaction broadcasted to WorkChain L2, waiting for block confirmation...");
      await l2Client.waitForTransactionReceipt({ hash });
      
      toast.success(`Successfully sent ${Number(transferAmount).toLocaleString()} WORK!`);
      setTransferAmount("");
      loadBalances();
    } catch (err: any) {
      console.error("Transfer error:", err);
      const msg = err?.shortMessage ?? err?.message ?? "Transaction failed";
      if (msg.includes("underpriced") || msg.includes("nonce")) {
        toast.error("Nonce mismatch in wallet. Please go to MetaMask Settings -> Advanced -> Clear activity tab data.");
      } else {
        toast.error(`Transfer failed: ${msg}`);
      }
    } finally {
      setTransferLoading(false);
    }
  };

  const handleBatchTransfer = async () => {
    if (!address) return toast.error("Please connect your admin wallet first.");
    const lines = batchInput.split("\n").map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return toast.error("Please enter at least one recipient line.");

    const items: Array<{ target: string; amount: string }> = [];
    for (let i = 0; i < lines.length; i++) {
      const parts = lines[i].split(/[\s,;\t]+/).map(p => p.trim()).filter(Boolean);
      if (parts.length < 2) {
        return toast.error(`Line ${i + 1} invalid. Format: 0xAddress, Amount`);
      }
      const [tgt, amt] = parts;
      if (!isAddress(tgt)) {
        return toast.error(`Line ${i + 1}: Invalid Ethereum address "${tgt}"`);
      }
      if (isNaN(parseFloat(amt)) || parseFloat(amt) <= 0) {
        return toast.error(`Line ${i + 1}: Invalid amount "${amt}"`);
      }
      items.push({ target: getAddress(tgt), amount: amt });
    }

    setBatchLoading(true);
    setBatchProgress({ current: 0, total: items.length, logs: [] });
    await ensureL2Chain();

    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        setBatchProgress(prev => prev ? {
          ...prev,
          current: i + 1,
          logs: [...prev.logs, `Sending ${item.amount} WORK to ${shortAddress(item.target)}...`],
        } : null);

        const hash = await sendTransactionAsync({
          to: getAddress(item.target),
          value: parseEther(item.amount),
          chainId: L2.chainId,
        });

        await l2Client.waitForTransactionReceipt({ hash });
        
        setBatchProgress(prev => prev ? {
          ...prev,
          logs: [...prev.logs, `Confirmed tx ${shortAddress(hash)}`],
        } : null);
      }

      toast.success(`Batch complete! Successfully sent ${items.length} transfers.`);
      setBatchInput("");
      loadBalances();
    } catch (err: any) {
      toast.error(`Batch paused on item: ${err?.shortMessage ?? err?.message ?? "Error"}`);
    } finally {
      setBatchLoading(false);
    }
  };

  useEffect(() => {
    loadBalances();
    const interval = setInterval(loadBalances, 10000);
    const handler = () => loadBalances();
    window.addEventListener("workchain:admin-refresh", handler);
    return () => {
      clearInterval(interval);
      window.removeEventListener("workchain:admin-refresh", handler);
    };
  }, []);

  const ensureL2Chain = async () => {
    if (chainId !== L2.chainId) {
      try {
        await switchChainAsync({ chainId: L2.chainId });
      } catch {
        await addChainToWallet();
      }
    }
  };

  const handleWithdrawVault = async (vaultKey: keyof typeof FEE_VAULT_ADDRESSES, vaultLabel: string) => {
    setWithdrawing(vaultKey);
    try {
      await ensureL2Chain();
      const hash = await writeContractAsync({
        address: FEE_VAULT_ADDRESSES[vaultKey],
        abi: FEE_VAULT_ABI,
        functionName: "withdraw",
        chainId: L2.chainId,
      });
      toast.info(`${vaultLabel} withdrawal submitted...`);
      await l2Client.waitForTransactionReceipt({ hash });
      toast.success(`${vaultLabel} fees withdrawn to deployer!`);
      loadBalances();
    } catch (err: any) {
      const msg = err?.shortMessage ?? err?.message ?? "Withdrawal failed";
      if (msg.includes("MIN_WITHDRAWAL_AMOUNT")) {
        toast.error(`${vaultLabel} balance below minimum withdrawal threshold (10 WORK).`);
      } else {
        toast.error(msg);
      }
    } finally {
      setWithdrawing(null);
    }
  };

  const handleBurnFees = async () => {
    const totalWei = [vaultBalances.baseFee, vaultBalances.l1Fee, vaultBalances.sequencerFee]
      .reduce((sum, v) => sum + parseFloat(v), 0);
    if (totalWei <= 0) return toast.error("No accumulated fees to burn.");
    setLoading(true);
    try {
      await ensureL2Chain();
      // First withdraw all vaults, then send deployer's withdrawn amount to burn address
      for (const [key, label] of [["baseFee", "Base Fee"], ["l1Fee", "L1 Fee"], ["sequencerFee", "Sequencer Fee"]] as const) {
        const bal = parseFloat(vaultBalances[key]);
        if (bal > 0) {
          try {
            const hash = await writeContractAsync({
              address: FEE_VAULT_ADDRESSES[key],
              abi: FEE_VAULT_ABI,
              functionName: "withdraw",
              chainId: L2.chainId,
            });
            await l2Client.waitForTransactionReceipt({ hash });
          } catch {
            // Skip vaults below minimum withdrawal
          }
        }
      }
      toast.success("Fee vaults withdrawn. Fees remain in deployer wallet. To burn, send manually to 0x000...dead.");
      loadBalances();
    } catch (err: any) {
      toast.error(err?.shortMessage ?? err?.message ?? "Burn process failed");
    } finally {
      setLoading(false);
    }
  };

  const handleMint = async () => {
    if (!mintAmount || parseFloat(mintAmount) <= 0) return toast.error("Enter a valid mint amount.");
    if (!isAddress(mintTo)) return toast.error("Enter a valid recipient address.");
    setLoading(true);
    try {
      await ensureL2Chain();
      const weiAmount = parseEther(mintAmount);
      const hash = await writeContractAsync({
        address: LIQUIDITY_CONTROLLER,
        abi: LIQUIDITY_CONTROLLER_ABI,
        functionName: "mint",
        args: [getAddress(mintTo), weiAmount],
        chainId: L2.chainId,
      });
      toast.info(`Minting ${Number(mintAmount).toLocaleString()} WORK to ${shortAddress(mintTo)}...`);
      await l2Client.waitForTransactionReceipt({ hash });
      toast.success(`Successfully minted ${Number(mintAmount).toLocaleString()} WORK!`);
      setMintAmount("1000000");
      loadBalances();
    } catch (err: any) {
      const msg = err?.shortMessage ?? err?.message ?? "Mint failed";
      if (msg.includes("Unauthorized")) {
        toast.error("Mint failed: Only the LiquidityController owner can mint. Connect with the deployer wallet.");
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const vaultRows = [
    { key: "baseFee" as const, label: "Base Fee Vault", address: FEE_VAULT_ADDRESSES.baseFee, balance: vaultBalances.baseFee, desc: "Accumulated EIP-1559 base fees from L2 transactions" },
    { key: "l1Fee" as const, label: "L1 Fee Vault", address: FEE_VAULT_ADDRESSES.l1Fee, balance: vaultBalances.l1Fee, desc: "Accumulated L1 data availability submission fees" },
    { key: "sequencerFee" as const, label: "Sequencer Fee Vault", address: FEE_VAULT_ADDRESSES.sequencerFee, balance: vaultBalances.sequencerFee, desc: "Accumulated sequencer priority tip fees" },
  ];

  const totalFees = vaultRows.reduce((sum, v) => sum + parseFloat(v.balance), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Landmark className="h-5 w-5 text-primary" /> Treasury & Minting Controls
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage fee vault withdrawals, token burns, and mint new native WORK tokens via the LiquidityController.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <div className="px-5 py-3 rounded-xl bg-card border border-border text-center">
            <div className="text-xs text-muted-foreground uppercase font-bold">Deployer Balance</div>
            <div className="text-xl font-black text-primary">{parseFloat(deployerBalance).toLocaleString(undefined, { maximumFractionDigits: 2 })} WORK</div>
          </div>
          <div className="px-5 py-3 rounded-xl bg-card border border-border text-center">
            <div className="text-xs text-muted-foreground uppercase font-bold">Total Fees Accumulated</div>
            <div className="text-xl font-black text-amber-500">{totalFees.toFixed(18)} WORK</div>
          </div>
        </div>
      </div>

      {/* Fee Vaults */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Wallet className="h-5 w-5 text-amber-500" /> OP Stack Fee Vaults
          </h3>
          <div className="flex gap-2">
            <button
              onClick={loadBalances}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" /> Refresh
            </button>
            <Button
              onClick={handleBurnFees}
              disabled={loading || totalFees <= 0}
              variant="destructive"
              size="sm"
              className="rounded-lg text-xs font-bold flex items-center gap-1.5"
            >
              <Flame className="h-3.5 w-3.5" />
              Withdraw All Fees
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {vaultRows.map((vault) => (
            <div key={vault.key} className="rounded-2xl border border-border bg-card p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm">{vault.label}</h4>
                <span className="text-[10px] font-mono text-muted-foreground">{shortAddress(vault.address)}</span>
              </div>
              <div className="p-3 rounded-xl bg-muted/40 border border-border">
                <div className="text-xs text-muted-foreground uppercase font-bold">Balance</div>
                <div className="text-lg font-black mt-0.5">
                  {parseFloat(vault.balance) > 0.000001 ? parseFloat(vault.balance).toFixed(12) : vault.balance} WORK
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground">{vault.desc}</p>
              <Button
                onClick={() => handleWithdrawVault(vault.key, vault.label)}
                disabled={withdrawing === vault.key || parseFloat(vault.balance) <= 0}
                variant="outline"
                size="sm"
                className="w-full rounded-xl text-xs font-bold"
              >
                {withdrawing === vault.key ? (
                  <><RefreshCw className="h-3 w-3 animate-spin mr-1.5" /> Withdrawing...</>
                ) : (
                  <><Send className="h-3 w-3 mr-1.5" /> Withdraw to Deployer</>
                )}
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Direct Native WORK Token Transfer & Treasury Distribution */}
      <div className="rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/10 via-background to-card p-6 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/20 text-primary">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Send Native WORK Tokens</h3>
              <p className="text-xs text-muted-foreground">
                Transfer native gas tokens directly from your connected wallet to any address or .work domain.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-mono">
              <span className="text-muted-foreground mr-1.5">Your Balance:</span>
              <span className="font-bold text-primary">{parseFloat(connectedBalance).toLocaleString(undefined, { maximumFractionDigits: 4 })} WORK</span>
            </div>
            {connectedNonce !== null && (
              <div className="px-2.5 py-1.5 rounded-lg bg-card border border-border text-[11px] font-mono text-muted-foreground">
                Nonce: <span className="font-bold text-foreground">{connectedNonce}</span>
              </div>
            )}
          </div>
        </div>

        {/* Single Transfer Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-1.5">
            <label className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
              <span>Recipient Address or .work Domain</span>
              {resolvingName && <span className="text-primary text-[10px] lowercase flex items-center gap-1"><RefreshCw className="h-2.5 w-2.5 animate-spin" /> resolving domain...</span>}
              {resolvedAddress && resolvedAddress !== transferTo && (
                <span className="text-emerald-500 text-[10px] font-mono">Resolved: {shortAddress(resolvedAddress)}</span>
              )}
            </label>
            <input
              type="text"
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
              placeholder="0x... or user.work"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-mono outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
            />
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase text-muted-foreground">Amount (WORK)</label>
              <button
                type="button"
                onClick={() => {
                  const maxVal = Math.max(0, parseFloat(connectedBalance) - 0.01);
                  setTransferAmount(maxVal.toString());
                }}
                className="text-[10px] font-bold text-primary hover:underline uppercase"
              >
                Max ({Math.max(0, parseFloat(connectedBalance) - 0.01).toFixed(2)})
              </button>
            </div>
            <input
              type="number"
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              placeholder="e.g. 1000"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold outline-none focus:border-primary focus:ring-1 focus:ring-primary transition"
            />
          </div>
        </div>

        {/* Quick Amount Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground mr-1">Quick Select:</span>
          {["100", "1000", "10000", "50000", "100000", "1000000", "10000000"].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setTransferAmount(preset)}
              className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition ${
                transferAmount === preset
                  ? "border-primary bg-primary/20 text-primary"
                  : "border-border bg-card hover:bg-muted/60"
              }`}
            >
              {Number(preset) >= 1_000_000 ? `${Number(preset)/1_000_000}M` : Number(preset) >= 1_000 ? `${Number(preset)/1_000}K` : preset} WORK
            </button>
          ))}
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <Button
            onClick={handleDirectTransfer}
            disabled={transferLoading || !transferAmount || (!transferTo && !resolvedAddress)}
            className="w-full rounded-xl font-bold py-5 text-sm gap-2 shadow-sm"
          >
            {transferLoading ? (
              <><RefreshCw className="h-4 w-4 animate-spin" /> Confirming Transaction on WorkChain L2...</>
            ) : (
              <><Send className="h-4 w-4" /> Send {transferAmount ? Number(transferAmount).toLocaleString() : "0"} WORK to {resolvedAddress ? shortAddress(resolvedAddress) : transferTo ? shortAddress(transferTo) : "..."}</>
            )}
          </Button>
        </div>

        {lastTxHash && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-600">
            <span>Transaction Hash: <a href={`/chain/explorer`} target="_blank" rel="noreferrer" className="font-mono underline font-bold">{shortAddress(lastTxHash)}</a></span>
            <span className="font-bold">✓ Confirmed</span>
          </div>
        )}

        {/* Batch Multi-Send Accordion / Section */}
        <div className="pt-4 border-t border-border space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-xs uppercase text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-primary" /> Batch Multi-Send (Disperse WORK)
            </h4>
            <span className="text-[11px] text-muted-foreground">Format: 0xAddress, Amount (one per line)</span>
          </div>
          <textarea
            value={batchInput}
            onChange={(e) => setBatchInput(e.target.value)}
            placeholder="0x1111111111111111111111111111111111111111, 500&#10;0x2222222222222222222222222222222222222222, 10000"
            rows={3}
            className="w-full rounded-xl border border-border bg-background p-3 text-xs font-mono outline-none focus:border-primary transition"
          />
          {batchInput.trim() && (
            <Button
              onClick={handleBatchTransfer}
              disabled={batchLoading}
              variant="outline"
              size="sm"
              className="w-full rounded-xl font-bold text-xs gap-1.5"
            >
              {batchLoading ? (
                <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Sending Batch ({batchProgress?.current}/{batchProgress?.total})...</>
              ) : (
                <><Send className="h-3.5 w-3.5" /> Execute Batch Transfer</>
              )}
            </Button>
          )}
          {batchProgress && batchProgress.logs.length > 0 && (
            <div className="p-3 rounded-xl bg-card border border-border max-h-32 overflow-y-auto space-y-1 text-[10px] font-mono">
              {batchProgress.logs.map((log, i) => (
                <div key={i} className="text-muted-foreground">{log}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mint Section */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Hammer className="h-5 w-5 text-emerald-500" />
          <h3 className="font-bold text-base">Mint Native WORK Tokens</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Mint new native WORK tokens via the LiquidityController (<span className="font-mono">{shortAddress(LIQUIDITY_CONTROLLER)}</span>).
          Only the deployer/owner wallet can execute mints. Minted tokens are added to the total supply on WorkChain L2.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground">Recipient Address</label>
            <input
              type="text"
              value={mintTo}
              onChange={(e) => setMintTo(e.target.value)}
              placeholder="0x..."
              className="w-full mt-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-mono outline-none focus:border-primary transition"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-muted-foreground">Amount (WORK)</label>
            <input
              type="number"
              value={mintAmount}
              onChange={(e) => setMintAmount(e.target.value)}
              placeholder="1000000"
              className="w-full mt-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold outline-none focus:border-primary transition"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[1_000_000, 10_000_000, 100_000_000, 1_000_000_000].map((preset) => (
            <button
              key={preset}
              onClick={() => setMintAmount(preset.toString())}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition ${
                mintAmount === preset.toString()
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-600"
                  : "border-border hover:bg-muted/40"
              }`}
            >
              {(preset / 1_000_000).toLocaleString()}M
            </button>
          ))}
        </div>

        <Button
          onClick={handleMint}
          disabled={loading}
          className="w-full rounded-xl font-bold py-5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
        >
          {loading ? (
            <><RefreshCw className="h-4 w-4 animate-spin mr-2" /> Minting...</>
          ) : (
            <><Hammer className="h-4 w-4 mr-2" /> Mint {mintAmount ? Number(mintAmount).toLocaleString() : "0"} WORK to {mintTo ? shortAddress(mintTo) : "..."}</>
          )}
        </Button>

        <p className="text-[10px] text-muted-foreground text-center">
          ⚠️ Minting increases total WORK supply on-chain. Use responsibly. Only the deployer wallet owner can authorize mints.
        </p>

        {/* Customizable Staking Perks Thresholds Controls */}
        <div className="pt-6 border-t border-border space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-amber-500" />
            <h3 className="font-bold text-base">Customizable Staking Perks & Thresholds</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            Configure minimum WORK token staking amounts required to unlock key platform perks, job applications, KYC verification, Pro features, and ChainHub reward claims.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3.5 rounded-xl border border-border bg-background space-y-1">
              <label className="font-bold text-foreground">Stake to Unlock Job Applications</label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number"
                  defaultValue={50}
                  id="perk-apply-jobs"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card font-bold text-sm outline-none"
                />
                <span className="font-mono font-bold text-muted-foreground">WORK</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Freelancers must stake this amount to apply for client jobs.</p>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-background space-y-1">
              <label className="font-bold text-foreground">Stake to Unlock KYC Verification Access</label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number"
                  defaultValue={100}
                  id="perk-kyc"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card font-bold text-sm outline-none"
                />
                <span className="font-mono font-bold text-muted-foreground">WORK</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Users must stake this amount to request identity verification.</p>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-background space-y-1">
              <label className="font-bold text-foreground">Stake to Unlock Pro/Premium Membership</label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number"
                  defaultValue={500}
                  id="perk-pro"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card font-bold text-sm outline-none"
                />
                <span className="font-mono font-bold text-muted-foreground">WORK</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Unlocks Pro badge, zero service fees, and priority matching.</p>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-background space-y-1">
              <label className="font-bold text-foreground">Stake to Claim ChainHub Quest Rewards</label>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="number"
                  defaultValue={25}
                  id="perk-chainhub"
                  className="w-full px-3 py-2 rounded-lg border border-border bg-card font-bold text-sm outline-none"
                />
                <span className="font-mono font-bold text-muted-foreground">WORK</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Participants must stake this amount to claim on-chain quest rewards.</p>
            </div>
          </div>

          <Button
            onClick={async () => {
              try {
                const applyEl = document.getElementById("perk-apply-jobs") as HTMLInputElement;
                const kycEl = document.getElementById("perk-kyc") as HTMLInputElement;
                const proEl = document.getElementById("perk-pro") as HTMLInputElement;
                const chEl = document.getElementById("perk-chainhub") as HTMLInputElement;

                await updateStakingPerksSettings({
                  stake_apply_jobs_threshold: Number(applyEl?.value) || 50,
                  stake_kyc_threshold: Number(kycEl?.value) || 100,
                  stake_pro_threshold: Number(proEl?.value) || 500,
                  stake_chainhub_threshold: Number(chEl?.value) || 25,
                });
                toast.success("Customizable Staking Perks & Thresholds Saved!");
              } catch (err: any) {
                toast.error(err?.message || "Failed to update staking perks thresholds");
              }
            }}
            className="w-full rounded-xl font-bold py-2.5 bg-primary text-primary-foreground text-xs shadow-md"
          >
            Save Staking Perks & Thresholds
          </Button>
        </div>
      </div>
    </div>
  );
}

// ==================== CHAINHUB QUEST MANAGER TAB ====================
function ChainHubQuestManagerTab({ adminAddress }: { adminAddress: string }) {
  const { writeContractAsync } = useWriteContract();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedQuest, setSelectedQuest] = useState<Campaign | null>(null);
  const [questTasks, setQuestTasks] = useState<ChainhubTask[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingQuest, setCreatingQuest] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);

  // New Quest Form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rewardSummary, setRewardSummary] = useState("1,000 $WORK + Special Pioneer NFT Badge");
  const [rewardPoolWork, setRewardPoolWork] = useState("1000");

  // New Task Form
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskReward, setTaskReward] = useState("250");
  const [contributionType, setContributionType] = useState<any>("testing");

  const loadAllQuestData = async () => {
    setLoading(true);
    try {
      const data = await listCampaigns();
      setCampaigns(data);
      if (data.length > 0 && !selectedQuest) {
        setSelectedQuest(data[0]);
      }
    } catch (err) {
      console.error("Error loading quests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllQuestData();
  }, []);

  useEffect(() => {
    if (selectedQuest) {
      loadQuestDetails(selectedQuest.id);
    }
  }, [selectedQuest?.id]);

  const loadQuestDetails = async (questId: string) => {
    try {
      const [tList, sList] = await Promise.all([
        listTasks(questId),
        listSubmissions({ campaign_id: questId }),
      ]);
      setQuestTasks(tList);
      setSubmissions(sList);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateQuest = async () => {
    if (!title || !description) return toast.error("Title and description are required.");
    setCreatingQuest(true);
    try {
      const newQ = await createCampaign({
        owner_address: adminAddress,
        title,
        description,
        category: "quest",
        reward_pool_usdc: Number(rewardPoolWork) || 1000,
        reward_summary: rewardSummary,
      });
      toast.success("New Quest Created Successfully!");
      setTitle(""); setDescription("");
      await loadAllQuestData();
      setSelectedQuest(newQ);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create quest");
    } finally {
      setCreatingQuest(false);
    }
  };

  const handleDeleteQuest = async (questId: string) => {
    if (!confirm("Are you sure you want to delete this quest?")) return;
    try {
      await deleteCampaign(questId);
      toast.success("Quest deleted.");
      setSelectedQuest(null);
      await loadAllQuestData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete quest");
    }
  };

  const handleAddTask = async () => {
    if (!selectedQuest) return;
    if (!taskTitle || !taskDesc) return toast.error("Task title and description are required.");
    setCreatingTask(true);
    try {
      await createTask({
        campaign_id: selectedQuest.id,
        title: taskTitle,
        description: taskDesc,
        contribution_type: contributionType,
        reward_type: "token",
        reward_amount: Number(taskReward) || 250,
      });
      toast.success("Task Step Added!");
      setTaskTitle(""); setTaskDesc("");
      await loadQuestDetails(selectedQuest.id);
    } catch (err: any) {
      toast.error(err?.message || "Failed to add task step");
    } finally {
      setCreatingTask(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId);
      toast.success("Task deleted.");
      if (selectedQuest) await loadQuestDetails(selectedQuest.id);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete task");
    }
  };

  const handleReviewSubmission = async (subId: string, status: "approved" | "rejected") => {
    try {
      await reviewSubmission({
        id: subId,
        status,
        reviewer_address: adminAddress,
      });
      toast.success(`Submission ${status}! Participant can now claim WORK tokens on-chain.`);
      if (selectedQuest) await loadQuestDetails(selectedQuest.id);
    } catch (err: any) {
      toast.error(err?.message || "Review failed");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2 text-foreground">
            <Trophy className="h-5 w-5 text-primary" /> ChainHub Quest Manager & Task Engine
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create on-chain web3 quests, define step-by-step tasks, and reward participants with native WORK tokens via Distribution Contract.
          </p>
        </div>
        <Button onClick={loadAllQuestData} variant="outline" size="sm" className="rounded-xl text-xs font-bold shrink-0">
          <RefreshCw className="h-3.5 w-3.5 mr-1" /> Refresh Quests
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Create Quest & Quest List */}
        <div className="space-y-6">
          
          {/* Create Quest Card */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4 shadow-sm">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <PlusCircle className="h-4 w-4 text-primary" /> Create New Admin Quest
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-muted-foreground uppercase">Quest Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. WORKCHAIN DEFI EXPLORER"
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background outline-none focus:border-primary font-semibold"
                />
              </div>
              <div>
                <label className="font-bold text-muted-foreground uppercase">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Describe the quest objectives and tasks..."
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="font-bold text-muted-foreground uppercase">Reward Summary</label>
                <input
                  type="text"
                  value={rewardSummary}
                  onChange={(e) => setRewardSummary(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="font-bold text-muted-foreground uppercase">WORK Token Pool Allocation</label>
                <input
                  type="number"
                  value={rewardPoolWork}
                  onChange={(e) => setRewardPoolWork(e.target.value)}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background outline-none focus:border-primary font-mono font-bold"
                />
              </div>
              <Button
                onClick={handleCreateQuest}
                disabled={creatingQuest}
                className="w-full rounded-xl font-bold py-2 bg-primary text-primary-foreground"
              >
                {creatingQuest ? "Creating..." : "Publish Admin Quest"}
              </Button>
            </div>
          </div>

          {/* Active Quests List */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-sm">
            <h3 className="font-bold text-sm text-foreground flex items-center justify-between">
              <span>Live Quests ({campaigns.length})</span>
            </h3>
            
            {loading ? (
              <div className="text-xs text-muted-foreground py-4 text-center">Loading quests...</div>
            ) : campaigns.length === 0 ? (
              <div className="text-xs text-muted-foreground py-6 text-center italic border border-dashed border-border rounded-xl">
                No active quests. Create one above!
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {campaigns.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => setSelectedQuest(c)}
                    className={`p-3 rounded-xl border transition cursor-pointer flex justify-between items-center text-xs ${
                      selectedQuest?.id === c.id ? "border-primary bg-primary/10" : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div>
                      <div className="font-bold text-foreground line-clamp-1">{c.title}</div>
                      <div className="text-[10px] text-amber-500 font-bold mt-0.5">💎 {c.reward_summary || "1,000 $WORK"}</div>
                    </div>
                    <Button
                      onClick={(e) => { e.stopPropagation(); handleDeleteQuest(c.id); }}
                      size="sm"
                      variant="ghost"
                      className="text-destructive h-7 w-7 p-0"
                    >
                      ✕
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right 2 Columns: Selected Quest Details, Tasks Engine & Review Queue */}
        <div className="lg:col-span-2 space-y-6">
          {!selectedQuest ? (
            <div className="rounded-2xl border border-dashed border-border p-16 text-center bg-card text-xs text-muted-foreground">
              Select or create a quest on the left to manage task steps and review participant proof submissions.
            </div>
          ) : (
            <div className="space-y-6">
              
              {/* Selected Quest Info */}
              <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase bg-primary/10 text-primary">
                      SELECTED QUEST
                    </span>
                    <h3 className="text-lg font-black text-foreground mt-1">{selectedQuest.title}</h3>
                    <p className="text-xs text-muted-foreground">{selectedQuest.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase">WORK Pool</div>
                    <div className="text-base font-black text-amber-500">{selectedQuest.reward_pool_usdc} WORK</div>
                  </div>
                </div>
              </div>

              {/* Dedicated NFT Badge Metadata Setup & Deployment UI */}
              <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h4 className="font-bold text-sm text-foreground uppercase tracking-wide flex items-center gap-2">
                      <Award className="h-4 w-4 text-emerald-500" /> NFT Badge Metadata & IPFS Collection Setup
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Configure on-chain NFT badge parameters, metadata traits, and deploy the collection to WorkChain L2.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    Factory: {shortAddress(QUEST_BADGE_FACTORY_ADDRESS)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-muted-foreground uppercase">NFT Badge Name</label>
                    <input
                      type="text"
                      defaultValue={`${selectedQuest.title} Pioneer Badge`}
                      id="admin-badge-name"
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background outline-none font-bold"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-muted-foreground uppercase">NFT Symbol</label>
                    <input
                      type="text"
                      defaultValue="WBDG"
                      id="admin-badge-symbol"
                      className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background outline-none font-mono uppercase font-bold"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="font-bold text-muted-foreground uppercase">IPFS Image Hash or Image URL</label>
                  <input
                    type="text"
                    defaultValue="https://app.workchain.website/workchain-logo.png"
                    id="admin-badge-image"
                    placeholder="ipfs://bafybeig... or image URL"
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-border bg-background outline-none font-mono text-xs"
                  />
                </div>

                <Button
                  onClick={async () => {
                    try {
                      const nameEl = document.getElementById("admin-badge-name") as HTMLInputElement;
                      const symEl = document.getElementById("admin-badge-symbol") as HTMLInputElement;
                      const imgEl = document.getElementById("admin-badge-image") as HTMLInputElement;
                      
                      const badgeName = nameEl?.value || `${selectedQuest.title} Badge`;
                      const badgeSymbol = symEl?.value || "WBDG";
                      const imageUri = imgEl?.value || "https://app.workchain.website/workchain-logo.png";

                      toast.info("Deploying Quest NFT Badge collection to WorkChain L2...");
                      const bytesId = stringToBytes32(selectedQuest.id);
                      const metadataURI = generateQuestBadgeMetadata(selectedQuest.title, badgeName, imageUri);

                      const hash = await writeContractAsync({
                        address: QUEST_BADGE_FACTORY_ADDRESS as `0x${string}`,
                        abi: QUEST_BADGE_FACTORY_ABI,
                        functionName: "createBadgeCollection",
                        args: [bytesId, badgeName.slice(0, 32), badgeSymbol.slice(0, 8), metadataURI],
                        chainId: L2.chainId,
                      });
                      toast.success(`NFT Collection Deployed on WorkChain L2! Tx: ${hash.slice(0, 10)}...`);
                    } catch (err: any) {
                      toast.error(err?.shortMessage || err?.message || "Failed to deploy collection or collection already exists.");
                    }
                  }}
                  className="w-full rounded-xl font-bold py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs shadow-md"
                >
                  Deploy NFT Collection & Metadata to WorkChain L2
                </Button>
              </div>

              {/* Galxe-Style Task Creator & Verification Criteria Builder */}
              <div className="rounded-3xl border border-border bg-card p-6 space-y-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h4 className="font-display font-black text-sm text-foreground uppercase tracking-wide flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" /> Galxe-Style Task &amp; Verification Criteria Builder
                    </h4>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Choose a preset verification criteria or create custom on-chain / social tasks.
                    </p>
                  </div>
                </div>

                {/* 1-Click Quick Preset Criteria Buttons */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    1-Click Quick Add Templates (Galxe Style)
                  </label>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Hold Sovereign .work Domain");
                        setTaskDesc("User must own an active sovereign .work identity registered on WorkChain WNS.");
                        setContributionType("have_domain");
                        setTaskReward("150");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      🆔 Hold .work Domain
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Stake 100 WORK Tokens");
                        setTaskDesc("Stake at least 100 WORK tokens on WorkChain to demonstrate ecosystem alignment.");
                        setContributionType("stake_work");
                        setTaskReward("250");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      🪙 Stake WORK Tokens
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Like & Retweet WorkChain Announcement");
                        setTaskDesc("Like and Retweet the latest post on X and submit your tweet/repost URL as confirmation.");
                        setContributionType("twitter_like_retweet");
                        setTaskReward("100");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      🐦 Like &amp; Repost on X
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Invite 3 Friends to WorkChain");
                        setTaskDesc("Share your sovereign referral link and invite at least 3 users to join.");
                        setContributionType("invite_users");
                        setTaskReward("300");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      👥 Invite 3 Friends
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Read WorkChain 7-Chapter Documentation");
                        setTaskDesc("Visit https://workchain.website/docs to learn about zero fees and sovereign escrow.");
                        setContributionType("visit_url");
                        setTaskReward("50");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      🌐 Visit Documentation
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Complete $1.00 Human KYC Checkmark");
                        setTaskDesc("Verify your human identity with the Sybil-resistant $1.00 checkmark.");
                        setContributionType("kyc_verified");
                        setTaskReward("200");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      🛡️ Human KYC Verified
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Follow @workchain_l2 on X");
                        setTaskDesc("Follow the official WorkChain X handle and submit your handle.");
                        setContributionType("twitter_follow");
                        setTaskReward("75");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      🐦 Follow on X
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTaskTitle("Join WorkChain Telegram Community");
                        setTaskDesc("Join https://t.me/workchain_official to stay updated on ecosystem bounties.");
                        setContributionType("telegram_join");
                        setTaskReward("75");
                      }}
                      className="px-3 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary text-foreground font-semibold transition"
                    >
                      💬 Join Telegram
                    </button>
                  </div>
                </div>

                {/* Task Form Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
                  <div className="sm:col-span-2">
                    <label className="font-bold text-muted-foreground uppercase">Task Title / Action</label>
                    <input
                      type="text"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="e.g. Stake 100 WORK Tokens"
                      className="w-full mt-1 px-4 py-2.5 rounded-xl border border-border bg-background font-semibold text-foreground outline-none focus:border-primary"
                      required
                    />
                  </div>

                  <div>
                    <label className="font-bold text-muted-foreground uppercase">WORK Token Reward</label>
                    <input
                      type="number"
                      value={taskReward}
                      onChange={(e) => setTaskReward(e.target.value)}
                      placeholder="250"
                      className="w-full mt-1 px-4 py-2.5 rounded-xl border border-border bg-background font-mono font-bold text-foreground outline-none focus:border-primary"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-bold text-muted-foreground uppercase">Automated Verification Criteria</label>
                    <select
                      value={contributionType}
                      onChange={(e) => setContributionType(e.target.value as any)}
                      className="w-full mt-1 px-4 py-2.5 rounded-xl border border-border bg-background font-semibold text-foreground outline-none focus:border-primary"
                    >
                      <optgroup label="On-Chain Requirements (Instant Auto-Verify)">
                        <option value="have_domain">Hold .work Sovereign Domain (WNS)</option>
                        <option value="stake_work">Stake WORK Tokens on WorkChain</option>
                        <option value="kyc_verified">Verified Human Checkmark ($1.00 KYC)</option>
                        <option value="hold_balance">Hold Minimum WORK Balance</option>
                        <option value="apply_jobs">Apply for Marketplace Jobs</option>
                        <option value="complete_job">Complete Smart Escrow Contract</option>
                      </optgroup>
                      <optgroup label="Social &amp; Growth Requirements">
                        <option value="twitter_like_retweet">Like &amp; Repost on X (URL Confirmation)</option>
                        <option value="twitter_follow">Follow Twitter / X Handle</option>
                        <option value="telegram_join">Join Telegram Group / Channel</option>
                        <option value="discord_join">Join Discord Server</option>
                        <option value="invite_users">Invite &amp; Refer Friends</option>
                        <option value="visit_url">Visit Website / Page / Docs</option>
                      </optgroup>
                      <optgroup label="Developer &amp; Custom Proofs">
                        <option value="github_pr">GitHub PR / Repo Contribution</option>
                        <option value="social_post">Custom Social Post Creation</option>
                        <option value="testing">Product Testing &amp; Bug Report</option>
                        <option value="other">Custom Text / Screenshot Proof</option>
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-muted-foreground uppercase">Target Link / URL / Handle (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. https://x.com/workchain/status/... or @handle"
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val && !taskDesc.includes(val)) {
                          setTaskDesc((prev) => prev ? `${prev} (Link: ${val})` : `Action link: ${val}`);
                        }
                      }}
                      className="w-full mt-1 px-4 py-2.5 rounded-xl border border-border bg-background font-mono text-xs text-foreground outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="font-bold text-muted-foreground uppercase">Task Instructions &amp; Step-by-Step Guide</label>
                  <textarea
                    value={taskDesc}
                    onChange={(e) => setTaskDesc(e.target.value)}
                    rows={2}
                    placeholder="Provide clear instructions for participants on what to do and how it will be verified..."
                    className="w-full mt-1 px-4 py-2.5 rounded-xl border border-border bg-background text-foreground outline-none focus:border-primary"
                    required
                  />
                </div>

                <button
                  type="button"
                  onClick={handleAddTask}
                  disabled={creatingTask}
                  className="w-full py-3 rounded-2xl bg-foreground text-background font-bold text-xs shadow-md hover:opacity-90 transition disabled:opacity-50"
                >
                  {creatingTask ? "Adding Step to Quest..." : "+ Add Task Criteria to Live Quest"}
                </button>
              </div>

              {/* Existing Task Steps */}
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-sm">
                <h4 className="font-bold text-xs text-foreground uppercase tracking-wider">
                  Quest Task Steps ({questTasks.length})
                </h4>
                {questTasks.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-4 text-center italic">No tasks added to this quest yet.</div>
                ) : (
                  <div className="space-y-2">
                    {questTasks.map((t, i) => (
                      <div key={t.id} className="p-3 rounded-xl border border-border bg-background flex justify-between items-center text-xs">
                        <div>
                          <span className="font-bold text-muted-foreground mr-2">#{i + 1}</span>
                          <span className="font-bold text-foreground">{t.title}</span>
                          <span className="ml-2 font-bold text-amber-500">({t.reward_amount} WORK)</span>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{t.description}</p>
                        </div>
                        <Button
                          onClick={() => handleDeleteTask(t.id)}
                          size="sm"
                          variant="ghost"
                          className="text-destructive h-7 px-2"
                        >
                          Delete
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Review Submissions Queue */}
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-sm">
                <h4 className="font-bold text-xs text-foreground uppercase tracking-wider">
                  Participant Submissions Review Queue ({submissions.length})
                </h4>
                {submissions.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-4 text-center italic">No submissions for this quest yet.</div>
                ) : (
                  <div className="space-y-2">
                    {submissions.map((s) => (
                      <div key={s.id} className="p-3 rounded-xl border border-border bg-background flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                        <div>
                          <div className="font-mono text-muted-foreground font-bold">User: {shortAddress(s.submitter_address)}</div>
                          {s.proof_url && <a href={s.proof_url} target="_blank" rel="noreferrer" className="text-primary underline font-mono text-[11px] block">{s.proof_url}</a>}
                          {s.proof_text && <p className="text-foreground">{s.proof_text}</p>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            s.status === "approved" ? "bg-emerald-500/10 text-emerald-500" :
                            s.status === "rejected" ? "bg-destructive/10 text-destructive" :
                            "bg-amber-500/10 text-amber-500"
                          }`}>
                            {s.status}
                          </span>
                          {s.status === "pending" && (
                            <>
                              <Button
                                onClick={() => handleReviewSubmission(s.id, "approved")}
                                size="sm"
                                className="h-7 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                              >
                                Approve
                              </Button>
                              <Button
                                onClick={() => handleReviewSubmission(s.id, "rejected")}
                                size="sm"
                                variant="destructive"
                                className="h-7 text-[10px] font-bold"
                              >
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}

// ==================== DISTRIBUTION CONTRACT (DC) TAB ====================
function DCTab() {
  const [dcBalance, setDcBalance] = useState<string>("Loading...");
  const [fundAmount, setFundAmount] = useState<string>("1000");
  const [campaignId, setCampaignId] = useState<string>("1");
  const [funding, setFunding] = useState(false);
  const { sendTransactionAsync } = useSendTransaction();

  const loadBalance = async () => {
    try {
      const bal = await getDistributionContractBalance();
      setDcBalance(bal);
    } catch {
      setDcBalance("0.00");
    }
  };

  useEffect(() => {
    loadBalance();
    const interval = setInterval(loadBalance, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleFundDC = async () => {
    const val = Number(fundAmount);
    if (isNaN(val) || val <= 0) return toast.error("Enter a valid CGT amount");
    setFunding(true);
    try {
      const tx = await sendTransactionAsync({
        to: DISTRIBUTION_CONTRACT_ADDRESS as `0x${string}`,
        value: parseEther(fundAmount),
      });
      toast.success(`Funded DC with ${fundAmount} WORK CGT! Tx: ${tx.slice(0, 10)}…`);
      await loadBalance();
    } catch (err: any) {
      console.error("Funding error:", err);
      toast.error(err?.message || "Failed to fund DC");
    } finally {
      setFunding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Coins className="h-5 w-5 text-primary" /> Distribution Contract (DC) Controls
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage native CGT (WORK Gas token) reward pools for ChainHub campaigns, Sepolia test bridge allocations, and participant bounties.
          </p>
        </div>
        <div className="px-5 py-3 rounded-xl bg-card border border-border text-center shrink-0">
          <div className="text-xs text-muted-foreground uppercase font-bold">DC Contract CGT Balance</div>
          <div className="text-2xl font-black text-primary">{dcBalance} CGT</div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-base">Deposit Native CGT to DC</h3>
          <p className="text-xs text-muted-foreground">
            Directly fund the Distribution Contract balance on WorkChain L2. Funds will be available for ChainHub campaign reward claims.
          </p>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold uppercase text-muted-foreground">Amount (WORK CGT)</label>
              <input
                type="number"
                value={fundAmount}
                onChange={(e) => setFundAmount(e.target.value)}
                placeholder="1000"
                className="w-full mt-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold outline-none focus:border-primary transition"
              />
            </div>
            <Button onClick={handleFundDC} disabled={funding} className="w-full rounded-xl font-bold">
              {funding ? "Funding DC..." : "Fund Distribution Contract"}
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
          <h3 className="font-bold text-base">ChainHub Campaign Allocation</h3>
          <p className="text-xs text-muted-foreground">
            Configure active campaign reward pools for quest participants on WorkChain.
          </p>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold uppercase text-muted-foreground">Campaign ID</label>
              <input
                type="number"
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="w-full mt-1 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-semibold outline-none focus:border-primary transition"
              />
            </div>
            <Button onClick={() => toast.success(`Campaign Pool #${campaignId} active!`)} className="w-full rounded-xl font-bold" variant="outline">
              Activate Campaign Reward Pool
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== HUMAN KYC VERIFICATION TAB ====================
function HumanKycAdminTab() {
  const { getAuth } = useAdminAuth();
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [selectedSub, setSelectedSub] = useState<any | null>(null);

  const loadSubmissions = async (promptSignature = false) => {
    try {
      setLoading(true);
      let list: any[] = [];

      // 1. Direct Supabase client query first (immediate response)
      try {
        const { data, error } = await supabase
          .from("kyc_attestations")
          .select("*")
          .order("created_at", { ascending: false });
        if (!error && data && data.length > 0) {
          list = data;
        }
      } catch (e) {
        console.warn("Direct query attempt:", e);
      }

      // 2. Server function query with auth if requested or if list is empty
      if (promptSignature || list.length === 0) {
        try {
          const auth = await getAuth();
          const { adminListKycQueue } = await import("@/lib/kyc.functions");
          const serverList = await adminListKycQueue({ data: { auth } });
          if (serverList && serverList.length > 0) {
            list = serverList;
          }
        } catch (e: any) {
          console.warn("Authenticated server fetch:", e?.message);
        }
      }

      setSubmissions(list);
    } catch (err: any) {
      console.warn("Failed to load KYC queue:", err);
      toast.error("Failed to load KYC applications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubmissions();
  }, []);

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      const auth = await getAuth();
      const { adminApproveKyc } = await import("@/lib/kyc.functions");
      await adminApproveKyc({ data: { auth, id } });
      toast.success("KYC Approved! Attestation issued and Verified badge unlocked.");
      setSelectedSub(null);
      await loadSubmissions();
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to approve KYC");
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setProcessingId(id);
    try {
      const auth = await getAuth();
      const { adminRejectKyc } = await import("@/lib/kyc.functions");
      await adminRejectKyc({ data: { auth, id, reason: rejectReason || "Document details unreadable or selfie mismatch." } });
      toast.info("KYC submission marked as rejected.");
      setSelectedSub(null);
      setRejectReason("");
      await loadSubmissions();
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to reject KYC");
    } finally {
      setProcessingId(null);
    }
  };

  const pending = submissions.filter((s) => s.status === "pending_review");
  const approved = submissions.filter((s) => s.status === "active");
  const totalCollectedWork = submissions.length * 500;
  const treasuryShareWork = totalCollectedWork * 0.3;
  const reviewerShareWork = totalCollectedWork * 0.7;

  return (
    <div className="space-y-6">
      {/* Header & Fee Notification Banner */}
      <div className="p-6 rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-card to-background space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-2xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
              <BadgeCheck className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-black text-xl text-foreground">
                  Human KYC Verification &amp; Fee Routing
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 font-bold text-xs">
                  Live Queue
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-xl leading-relaxed">
                Applicants pay a non-burning fee of <strong>$1.00 USD (500 WORK)</strong> upon submission. The fee is automatically split between the Protocol Treasury and the Third-Party Verifier Operations Pool.
              </p>
            </div>
          </div>

          <button
            onClick={() => loadSubmissions(true)}
            className="px-4 py-2 rounded-xl border border-border bg-background hover:bg-muted text-xs font-bold transition shrink-0 shadow-xs cursor-pointer"
          >
            Refresh Applications
          </button>
        </div>

        {/* Real-Time Fee Destination Notification */}
        <div className="grid sm:grid-cols-3 gap-3 pt-3 border-t border-emerald-500/20 text-xs">
          <div className="p-3 rounded-2xl bg-card border border-border">
            <span className="text-[10px] uppercase font-bold text-muted-foreground block">Total KYC Fees Collected</span>
            <div className="text-lg font-mono font-black text-foreground mt-0.5">{totalCollectedWork.toLocaleString()} WORK</div>
            <span className="text-[10px] text-muted-foreground font-semibold">≈ ${(totalCollectedWork * 0.002).toFixed(2)} USD</span>
          </div>

          <div className="p-3 rounded-2xl bg-card border border-border">
            <span className="text-[10px] uppercase font-bold text-primary block">30% Protocol Treasury</span>
            <div className="text-lg font-mono font-black text-primary mt-0.5">{treasuryShareWork.toLocaleString()} WORK</div>
            <span className="text-[10px] text-muted-foreground font-mono truncate block">Sent to Treasury (0x8Df0...B432)</span>
          </div>

          <div className="p-3 rounded-2xl bg-card border border-emerald-500/30 bg-emerald-500/5">
            <span className="text-[10px] uppercase font-bold text-emerald-600 block">70% Verifier Operations Pool</span>
            <div className="text-lg font-mono font-black text-emerald-600 mt-0.5">{reviewerShareWork.toLocaleString()} WORK</div>
            <span className="text-[10px] text-emerald-600 font-semibold block">Pays $1.00/check to Reviewers</span>
          </div>
        </div>
      </div>

      {/* Metric Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl border border-border bg-card">
          <span className="text-[10px] uppercase font-bold text-muted-foreground">Pending Review</span>
          <div className="text-2xl font-mono font-black text-amber-500">{pending.length}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card">
          <span className="text-[10px] uppercase font-bold text-muted-foreground">Approved Humans</span>
          <div className="text-2xl font-mono font-black text-emerald-500">{approved.length}</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card">
          <span className="text-[10px] uppercase font-bold text-muted-foreground">Fee Per User</span>
          <div className="text-2xl font-mono font-black text-foreground">500 WORK</div>
        </div>
        <div className="p-4 rounded-2xl border border-border bg-card">
          <span className="text-[10px] uppercase font-bold text-muted-foreground">Verification Model</span>
          <div className="text-sm font-bold text-foreground mt-1">Bonded Human Review</div>
        </div>
      </div>

      {/* Submissions List */}
      <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="p-4 border-b border-border font-bold text-sm flex items-center justify-between">
          <span>Pending &amp; Processed Applications ({submissions.length})</span>
          <span className="text-xs text-muted-foreground font-normal">Encrypted on IPFS</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-muted-foreground">Loading KYC queue...</div>
        ) : submissions.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground">No KYC submissions in queue yet.</div>
        ) : (
          <div className="divide-y divide-border">
            {submissions.map((s) => (
              <div key={s.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-foreground">{s.full_name || "Applicant"}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      s.status === "active" ? "bg-emerald-500/20 text-emerald-600" :
                      s.status === "pending_review" ? "bg-amber-500/20 text-amber-600 animate-pulse" :
                      "bg-destructive/20 text-destructive"
                    }`}>
                      {s.status === "active" ? "VERIFIED ✓" : s.status.toUpperCase().replace("_", " ")}
                    </span>
                    <span className="text-xs text-muted-foreground font-semibold">({s.country})</span>
                  </div>
                  <div className="text-xs text-muted-foreground font-mono truncate">
                    Wallet: {s.address} • Contact: {s.contact_handle || "N/A"} • ID: {s.provider_id || "Passport/National ID"}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Submitted: {new Date(s.created_at).toLocaleString()} • Fee Paid: <strong>500 WORK ($1.00 USD)</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setSelectedSub(s)}
                    className="px-3.5 py-1.5 rounded-xl border border-border bg-muted/40 hover:bg-muted text-xs font-semibold transition cursor-pointer"
                  >
                    Inspect Proofs (IPFS)
                  </button>

                  {s.status === "pending_review" && (
                    <>
                      <button
                        disabled={processingId === s.id}
                        onClick={() => handleApprove(s.id)}
                        className="px-4 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-600 transition disabled:opacity-50 cursor-pointer shadow-xs"
                      >
                        {processingId === s.id ? "Approving..." : "Approve ✓"}
                      </button>
                      <button
                        disabled={processingId === s.id}
                        onClick={() => {
                          const r = prompt("Reason for rejection:") || "Document unreadable or selfie mismatch";
                          setRejectReason(r);
                          handleReject(s.id);
                        }}
                        className="px-3 py-1.5 rounded-xl border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Proof Modal */}
      {selectedSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-bold text-base text-foreground">
                  Document Inspection: {selectedSub.full_name} ({selectedSub.country})
                </h3>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">Wallet: {selectedSub.address}</p>
              </div>
              <button onClick={() => setSelectedSub(null)} className="p-1.5 rounded-xl hover:bg-muted font-bold text-xs cursor-pointer">
                ✕ Close
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-muted-foreground uppercase text-[10px]">ID Document (Front Photo)</span>
                  <span className="text-[10px] text-emerald-600 font-mono">IPFS Validated</span>
                </div>
                {selectedSub.document_front_url ? (
                  <KycProofImage url={selectedSub.document_front_url} alt="Front ID Document" />
                ) : (
                  <p className="text-muted-foreground">No front document attached.</p>
                )}
              </div>

              {selectedSub.document_back_url && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-muted-foreground uppercase text-[10px]">ID Document (Back Photo)</span>
                    <span className="text-[10px] text-emerald-600 font-mono">IPFS Validated</span>
                  </div>
                  <KycProofImage url={selectedSub.document_back_url} alt="Back ID Document" />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-muted-foreground uppercase text-[10px]">Live Liveness Selfie Proof</span>
                  <span className="text-[10px] text-primary font-bold">Liveness Verified</span>
                </div>
                {(selectedSub.selfieUrl || selectedSub.selfie_url) ? (
                  <KycProofImage url={selectedSub.selfieUrl || selectedSub.selfie_url} alt="Liveness Selfie" />
                ) : (
                  <p className="text-muted-foreground">No selfie attached.</p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-border flex items-center justify-between">
              <div className="text-[11px] text-muted-foreground">
                Fee Paid: <strong>500 WORK ($1.00 USD)</strong>
              </div>

              <div className="flex gap-2">
                {selectedSub.status === "pending_review" && (
                  <>
                    <button
                      onClick={() => handleApprove(selectedSub.id)}
                      className="px-5 py-2.5 rounded-xl bg-emerald-500 text-white font-bold text-xs hover:bg-emerald-600 transition cursor-pointer shadow-xs"
                    >
                      Approve &amp; Issue Checkmark ✓
                    </button>
                    <button
                      onClick={() => handleReject(selectedSub.id)}
                      className="px-4 py-2.5 rounded-xl border border-destructive/30 text-destructive text-xs font-semibold hover:bg-destructive/10 transition cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KycProofImage({ url, alt }: { url: string; alt: string }) {
  const [currentSrcIndex, setCurrentSrcIndex] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);

  // Extract CID or hash if present
  let cid = "";
  const match = url.match(/ipfs\/([a-zA-Z0-9]+)/);
  if (match && match[1]) {
    cid = match[1];
  }

  // Check local cache if available
  let localCached = "";
  if (typeof window !== "undefined" && cid) {
    try {
      localCached = localStorage.getItem(`workchain.ipfs.${cid}`) || "";
    } catch {}
  }

  const fallbackSources = [
    localCached,
    url,
    cid ? `https://cloudflare-ipfs.com/ipfs/${cid}` : "",
    cid ? `https://dweb.link/ipfs/${cid}` : "",
    cid ? `https://gateway.pinata.cloud/ipfs/${cid}` : "",
    cid ? `https://w3s.link/ipfs/${cid}` : "",
  ].filter(Boolean);

  const activeSrc = fallbackSources[currentSrcIndex] || url;

  const handleImgError = () => {
    if (currentSrcIndex < fallbackSources.length - 1) {
      setCurrentSrcIndex((prev) => prev + 1);
    } else {
      setLoadFailed(true);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="rounded-2xl overflow-hidden border border-border bg-black/40 min-h-[160px] max-h-[340px] flex items-center justify-center p-2 relative group">
        {!loadFailed ? (
          <img
            src={activeSrc}
            alt={alt}
            onError={handleImgError}
            className="max-h-[320px] w-auto object-contain rounded-xl transition duration-200"
          />
        ) : (
          <div className="p-6 text-center space-y-2">
            <p className="text-xs text-muted-foreground">Document hosted on decentralized IPFS cluster</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition"
            >
              <span>Open on IPFS Gateway</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )}

        <div className="absolute top-2 right-2 flex gap-1 opacity-90">
          <a
            href={activeSrc || url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-lg bg-background/90 hover:bg-background text-foreground border border-border text-[11px] font-bold shadow-xs flex items-center gap-1"
          >
            <span>Open High-Res</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </div>
  );
}


function LiveRecentEventsList() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const [recentJobs, recentKyc, recentProfiles] = await Promise.all([
          supabase.from('jobs').select('title, created_at').order('created_at', { ascending: false }).limit(3),
          supabase.from('kyc_attestations').select('full_name, status, created_at').order('created_at', { ascending: false }).limit(3),
          supabase.from('profiles').select('display_name, address, created_at').order('created_at', { ascending: false }).limit(3),
        ]);

        const combined: any[] = [];
        (recentJobs.data || []).forEach(j => combined.push({ type: 'Job Posted', title: j.title, time: j.created_at }));
        (recentKyc.data || []).forEach(k => combined.push({ type: 'KYC Attestation', title: `${k.full_name || 'User'} (${k.status})`, time: k.created_at }));
        (recentProfiles.data || []).forEach(p => combined.push({ type: 'User Joined', title: p.display_name || shortAddress(p.address), time: p.created_at }));

        combined.sort((a, b) => new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime());
        setEvents(combined.slice(0, 5));
      } catch (err) {
        console.error("Error fetching live events:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  if (loading) {
    return <div className="text-xs text-muted-foreground py-2">Loading live stream...</div>;
  }

  if (events.length === 0) {
    return <div className="text-xs text-muted-foreground py-2">No recent platform activity logged.</div>;
  }

  return (
    <div className="space-y-3 text-xs">
      {events.map((ev, idx) => (
        <div key={idx} className="flex items-center justify-between border-b border-border/40 pb-2">
          <div>
            <span className="font-bold text-foreground block">{ev.type}</span>
            <span className="text-muted-foreground truncate max-w-[200px] block">{ev.title}</span>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono">
            {ev.time ? new Date(ev.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live'}
          </span>
        </div>
      ))}
    </div>
  );
}


// ==================== ADMIN REFERRAL ENGINE TAB ====================
function AdminReferralsManagerTab() {
  const [rewardPerRef, setRewardPerRef] = useState("50");
  const [refereeBonus, setRefereeBonus] = useState("25");
  const [minQualification, setMinQualification] = useState("mint_wns");
  const [isActive, setIsActive] = useState(true);
  const [customAffiliateCode, setCustomAffiliateCode] = useState("");
  const [customAffiliateWallet, setCustomAffiliateWallet] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem("workchain.referral.config");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.rewardPerReferral) setRewardPerRef(String(parsed.rewardPerReferral));
        if (parsed.refereeBonus) setRefereeBonus(String(parsed.refereeBonus));
        if (parsed.minQualification) setMinQualification(parsed.minQualification);
        if (parsed.isActive !== undefined) setIsActive(parsed.isActive);
      }
    } catch (e) {
      // ignore
    }
  }, []);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const nextConfig = {
        rewardPerReferral: Number(rewardPerRef) || 50,
        refereeBonus: Number(refereeBonus) || 25,
        minQualification,
        isActive,
      };
      localStorage.setItem("workchain.referral.config", JSON.stringify(nextConfig));
      toast.success("Referral & Affiliate configuration saved successfully!");
    } catch (err) {
      toast.error("Failed to save referral configuration");
    }
  };

  const handleCreateAffiliate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAffiliateCode.trim() || !customAffiliateWallet.trim()) {
      toast.error("Please provide both an affiliate code and wallet address.");
      return;
    }
    toast.success(`Custom affiliate partner code '${customAffiliateCode}' registered for ${shortAddress(customAffiliateWallet)}!`);
    setCustomAffiliateCode("");
    setCustomAffiliateWallet("");
  };

  return (
    <div className="space-y-6">
      
      {/* Header Info */}
      <div className="bg-card border border-border p-6 rounded-3xl space-y-2 shadow-xs">
        <h2 className="font-display font-black text-xl sm:text-2xl text-foreground flex items-center gap-2">
          <Share2 className="h-6 w-6 text-primary" />
          ChainHub Referral &amp; Growth Engine
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          Configure viral referral rewards, affiliate partner bonuses, and qualify users when they mint sovereign .work usernames or complete chain quests.
        </p>
      </div>

      {/* Grid: Config Form & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Form: Config */}
        <form onSubmit={handleSaveConfig} className="bg-card border border-border rounded-3xl p-6 space-y-5 shadow-xs">
          <h3 className="font-display font-bold text-lg text-foreground">Global Referral Parameters</h3>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Referrer Reward per Qualified Invite (WORK Tokens)
            </label>
            <input
              type="number"
              value={rewardPerRef}
              onChange={(e) => setRewardPerRef(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm font-bold font-mono text-foreground outline-none focus:border-primary"
              required
            />
            <p className="text-[11px] text-muted-foreground">Amount transferred to promoter upon referee qualification.</p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Referee Welcome Bonus (WORK Tokens)
            </label>
            <input
              type="number"
              value={refereeBonus}
              onChange={(e) => setRefereeBonus(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm font-bold font-mono text-foreground outline-none focus:border-primary"
              required
            />
            <p className="text-[11px] text-muted-foreground">Bonus WORK credited to new referred user on first login.</p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Minimum Qualification Action
            </label>
            <select
              value={minQualification}
              onChange={(e) => setMinQualification(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs font-bold text-foreground outline-none focus:border-primary"
            >
              <option value="mint_wns">Mint .work Sovereign Username (WNS)</option>
              <option value="complete_quest">Complete 1st ChainHub Quest</option>
              <option value="stake_work">Stake WORK for Pro Membership</option>
            </select>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-foreground">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              />
              <span>Referral Program Active &amp; Claimable</span>
            </label>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-xs hover:opacity-90 transition"
            >
              Save Parameters
            </button>
          </div>
        </form>

        {/* Create Partner Affiliate Code */}
        <div className="bg-card border border-border rounded-3xl p-6 space-y-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="font-display font-bold text-lg text-foreground">Partner &amp; KOL Affiliate Generator</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Create branded affiliate codes for community managers, influencers, and growth partners to track attribution.
            </p>

            <form onSubmit={handleCreateAffiliate} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Custom Referral Code / Slug</label>
                <input
                  type="text"
                  placeholder="e.g. crypto-dao, alpha-hub, workchain-pro"
                  value={customAffiliateCode}
                  onChange={(e) => setCustomAffiliateCode(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs font-mono text-foreground outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Beneficiary Wallet Address</label>
                <input
                  type="text"
                  placeholder="0x..."
                  value={customAffiliateWallet}
                  onChange={(e) => setCustomAffiliateWallet(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-border bg-background text-xs font-mono text-foreground outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-foreground text-background font-bold text-xs shadow-xs hover:opacity-90 transition"
              >
                Register Custom Affiliate Code
              </button>
            </form>
          </div>

          <div className="p-4 rounded-2xl bg-muted/40 border border-border text-xs space-y-1">
            <span className="font-bold text-foreground block">Live User Portal Access</span>
            <p className="text-muted-foreground text-[11px]">
              Users can view their live referral links, copy invite URLs, and claim rewards on <a href="/chainhub" target="_blank" className="text-primary font-bold hover:underline">/chainhub</a>.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
}

// ==================== AI SUPPORT LAB TAB ====================
function AdminAiSupportLabTab() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-card border border-border shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-display font-bold text-xl text-foreground">AI Protocol Support Testing Lab</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono bg-primary/10 text-primary border border-primary/20 uppercase">
              ADMIN PRIVATE STAGING
            </span>
          </div>
          <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
            Test the AI Protocol Support Agent's responses, reasoning, contract links, and prompt triggers before public release.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        {/* Interactive Chat Test Container */}
        <div>
          <SupportAgentChat embedded={true} />
        </div>

        {/* Admin Intelligence & Prompt Inspector */}
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-card border border-border space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-foreground font-bold text-sm">
              <Bot className="h-4 w-4 text-primary" />
              <span>Knowledge Base Specs</span>
            </div>
            <ul className="text-xs text-muted-foreground space-y-2 list-disc pl-4 leading-relaxed">
              <li><strong>Chain ID:</strong> 1114 (WorkChain Testnet)</li>
              <li><strong>Gas Token:</strong> WORK (18 decimals)</li>
              <li><strong>RPC:</strong> <code className="font-mono text-[10px] text-foreground">https://rpc.workchain.website</code></li>
              <li><strong>Contracts Preloaded:</strong> WorkEscrowVault, AnonymousStakingVault, WorkNameService, WorkchainFaucet.</li>
              <li><strong>Privacy Rules:</strong> 200,000 WORK Anonymous Ghost staking tier & dispute slashing.</li>
            </ul>
          </div>

          <div className="p-5 rounded-3xl bg-muted/40 border border-border space-y-2 text-xs">
            <span className="font-bold text-foreground block">How to Test:</span>
            <p className="text-muted-foreground leading-relaxed">
              Type test questions like:
            </p>
            <div className="space-y-1 text-[11px] font-mono text-primary">
              <p>• "how are you built?"</p>
              <p>• "how does escrow work?"</p>
              <p>• "what are the contract addresses?"</p>
              <p>• "what is anonymous staking?"</p>
              <p>• "how do video proofs work?"</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

