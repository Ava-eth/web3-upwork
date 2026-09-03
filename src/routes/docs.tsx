import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Layers, Shield, Fingerprint, Coins, Navigation, Trophy, Lock,
  Search, ExternalLink, Copy, Check, ChevronRight, BookOpen,
  Terminal, ArrowRight, Code2, AlertTriangle, ShieldCheck, Zap,
  DollarSign, Clock, Users, Globe, CheckCircle2, MessageSquare, Briefcase, FileText,
  Server, Database, Scale, Plus, RefreshCw, Cpu, TrendingUp
} from "lucide-react";
import { 
  ZeroFeeIcon, EscrowVaultIcon, InstantSettlementIcon, L2RollupIcon, 
  WnsIdentityIcon, ErrandRadarIcon, WorkCoinIcon, AnonymousGhostIcon,
  YieldStakingIcon, RealYieldDistributionIcon
} from "@/components/icons/workchain-icons";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { toast } from "sonner";
import { L2, addChainToWallet } from "@/lib/l2-chain";
import { FAUCET_ADDRESS } from "@/lib/faucet";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Protocol Documentation & Network Architecture | WorkChain" },
      {
        name: "description",
        content:
          "Official documentation and network architecture for WorkChain: Protected smart escrow, 0% platform fees, sovereign WNS names, WORK token gas parameters, and OP Stack L2 integration specs.",
      },
      { name: "keywords", content: "WorkChain docs, OP Stack L2 architecture, smart escrow contracts, WNS documentation, WORK token specs, Web3 labor protocol" },
      { property: "og:title", content: "Protocol Documentation & Network Architecture | WorkChain" },
      {
        property: "og:description",
        content:
          "Learn how WorkChain connects clients and freelancers with instant protected escrow, zero platform fees, and high-performance Layer 2 blockchain rails.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://workchain.website/docs" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:title", content: "Protocol Documentation & Network Architecture | WorkChain" },
      { name: "twitter:description", content: "Learn how WorkChain connects clients and freelancers with instant protected escrow, zero platform fees, and high-performance Layer 2 blockchain rails." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/docs" }],
  }),
  component: GitBookDocsPage,
});

interface DocSection {
  id: string;
  category: string;
  title: string;
  badge?: string;
  description: string;
  content: React.ReactNode;
}

function GitBookDocsPage() {
  const [activeSection, setActiveSection] = useState("welcome");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [addingChain, setAddingChain] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (hash) {
        setActiveSection(hash);
      }
    }
  }, []);

  const copyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleAddChain = async () => {
    setAddingChain(true);
    try {
      await addChainToWallet();
      toast.success("WorkChain added to your wallet successfully!");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to add WorkChain to wallet");
    } finally {
      setAddingChain(false);
    }
  };

  const SECTIONS: DocSection[] = [
    {
      id: "welcome",
      category: "1. Getting Started",
      title: "Welcome to WorkChain",
      badge: "Overview",
      description: "A fast, open, and secure freelance marketplace where clients and freelancers work directly with zero middleman commissions and automatic payment protection.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p className="text-base text-foreground font-medium">
            WorkChain is built to fix everything broken with traditional freelance platforms like Upwork and Fiverr: high 20% platform cuts, delayed bank payouts, unfair account suspensions, and lack of true payment security.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 my-6">
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-2">
              <div className="p-2 w-fit rounded-xl bg-primary/10 text-primary">
                <DollarSign className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-foreground text-sm">0% Platform Cut</h4>
              <p className="text-xs text-muted-foreground">
                Freelancers keep 100% of their earnings. Clients don't pay 5% processing markups.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-2">
              <div className="p-2 w-fit rounded-xl bg-emerald-500/10 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-foreground text-sm">Protected Upfront Escrow</h4>
              <p className="text-xs text-muted-foreground">
                Payment is funded upfront into a smart vault before work starts. Freelancers are guaranteed payment upon delivery.
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-2">
              <div className="p-2 w-fit rounded-xl bg-amber-500/10 text-amber-600">
                <Zap className="h-5 w-5" />
              </div>
              <h4 className="font-bold text-foreground text-sm">Instant Global Payouts</h4>
              <p className="text-xs text-muted-foreground">
                Funds release in seconds directly to your wallet. No 14-day bank holding periods or geographic restrictions.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "escrow",
      category: "2. Protocol Mechanics",
      title: "Smart Contract Escrow",
      badge: "Core Vault",
      description: "How WorkChain's non-custodial smart escrow vault secures payments and guarantees automated settlement without third-party delay.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            WorkChain's <code className="font-mono text-foreground font-bold">WorkEscrowVault</code> (deployed at <code className="font-mono text-xs text-primary">0xC491d958332037BB792400c10A0CD5EDAAe18062</code>) eliminates payment disputes by locking agreed milestone funds before work starts.
          </p>
          <div className="rounded-2xl border border-border bg-muted/40 p-5 space-y-3">
            <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Key Escrow Guarantees:
            </h4>
            <ul className="list-disc pl-5 space-y-1.5 text-xs">
              <li><strong>Non-Custodial:</strong> Neither WorkChain nor any third party holds custody of user funds.</li>
              <li><strong>Multi-Milestone Tracking:</strong> Projects can be broken into structured deliverable stages with independent budget releases.</li>
              <li><strong>Instant Automated Release:</strong> When the client approves, funds transfer immediately to the freelancer's wallet.</li>
              <li><strong>Single-Tier Human Dispute Resolution:</strong> If an appeal is opened, an authorized human admin joins the private chat to inspect proofs and arbitrate.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: "staking-rules",
      category: "2. Protocol Mechanics",
      title: "The 2 Staking Systems: Abstract Yield vs Anonymous Security",
      badge: "Dual Staking",
      description: "Understand the dual-model architecture of WorkChain staking: Abstract Yield & Reputation Staking for all users, and Anonymous Ghost Staking for privacy users.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p className="text-foreground font-medium">
            WorkChain features two distinct staking mechanisms tailored for different user goals:
          </p>

          <div className="grid sm:grid-cols-2 gap-6">
            {/* System 1: Abstract Staking */}
            <div className="p-5 rounded-3xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-600 font-bold text-base">
                <YieldStakingIcon className="h-5 w-5" />
                <span>1. Abstract Yield &amp; Pro Staking</span>
              </div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-bold uppercase tracking-wider font-mono">
                Open to All Users &amp; Stakers
              </span>
              <ul className="text-xs space-y-2 list-disc pl-4 text-muted-foreground">
                <li><strong>70% Real Yield Distribution:</strong> 70% of all application bond fees across the network are automatically routed into the Distribution Contract (DC) and paid to WORK stakers.</li>
                <li><strong>Pro Reputation Tiers:</strong> Unlocks Tier 1/2/3 badges, highlighted profile rankings, and priority proposal visibility.</li>
                <li><strong>Self-Custody Verification:</strong> Tokens remain under your control with a 7-day unbonding safety period.</li>
              </ul>
            </div>

            {/* System 2: Anonymous Staking */}
            <div className="p-5 rounded-3xl border border-primary/30 bg-primary/5 space-y-3">
              <div className="flex items-center gap-2 text-primary font-bold text-base">
                <AnonymousGhostIcon className="h-5 w-5" />
                <span>2. Anonymous Ghost Security Staking</span>
              </div>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider font-mono">
                For Pseudonymous / No-KYC Accounts
              </span>
              <ul className="text-xs space-y-2 list-disc pl-4 text-muted-foreground">
                <li><strong>200,000 WORK Security Stake:</strong> Allows users to bid and post without KYC verification.</li>
                <li><strong>Anti-Fraud Protection:</strong> Deposited into the <code className="font-mono text-[10px] text-foreground">AnonymousStakingVault</code> as collateral against malicious non-delivery or fraud.</li>
                <li><strong>Dispute Slashing:</strong> If an anonymous user acts maliciously, their 200,000 WORK stake is slashed during arbitration to reimburse the victim.</li>
                <li><strong>Fee:</strong> 7.00% platform fee (vs 0.00% for KYC-verified members).</li>
              </ul>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "errands-specs",
      category: "2. Protocol Mechanics",
      title: "Errands & Cryptographic Video Proofs",
      badge: "Real-World Tasks",
      description: "Geolocation boundaries, SHA-256 local encrypted video hashing, and 24-hour auto-release timers.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            WorkChain expands beyond digital software gigs to local real-world errands (hardware deliveries, mystery shopping, document signing, inspection):
          </p>
          <div className="rounded-2xl border border-border bg-muted/40 p-5 space-y-3">
            <ul className="list-disc pl-5 space-y-2 text-xs">
              <li><strong>500-Meter Proximity Gate:</strong> Haversine calculations ensure runners are on-site before initiating delivery proofs.</li>
              <li><strong>SHA-256 Video Hashing:</strong> Videos recorded in-browser are cryptographically hashed using Web Crypto SHA-256 and stored locally in IndexedDB.</li>
              <li><strong>24-Hour Timeout Auto-Release:</strong> If proof is submitted and the client remains unresponsive for 24 hours, the smart escrow automatically releases funds to the runner.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: "network-architecture",
      category: "3. Layer 2 Rollup",
      title: "Network Parameters & RPC Endpoints",
      badge: "Chain Specs",
      description: "Complete network configuration parameters, JSON-RPC endpoints, Chain ID, Faucet address, and canonical contract registry.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-primary/20 bg-primary/5">
            <div>
              <h4 className="font-bold text-foreground text-sm">One-Click Wallet Integration</h4>
              <p className="text-xs text-muted-foreground">Add WorkChain Testnet directly to MetaMask, Rabby, or Coinbase Wallet.</p>
            </div>
            <button
              onClick={handleAddChain}
              disabled={addingChain}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 transition disabled:opacity-50 shrink-0 shadow-xs"
            >
              {addingChain ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              <span>Add WorkChain to Wallet</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1 font-mono text-xs">
              <span className="text-muted-foreground text-[10px] block uppercase font-bold">Network Name</span>
              <span className="font-bold text-foreground text-sm">{L2.name}</span>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1 font-mono text-xs">
              <span className="text-muted-foreground text-[10px] block uppercase font-bold">Chain ID</span>
              <span className="font-bold text-foreground text-sm">{L2.chainId} (Hex: 0x45a)</span>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1 font-mono text-xs">
              <span className="text-muted-foreground text-[10px] block uppercase font-bold">Native Gas Token</span>
              <span className="font-bold text-foreground text-sm">WORK (18 decimals)</span>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1 font-mono text-xs">
              <span className="text-muted-foreground text-[10px] block uppercase font-bold">L1 Settlement Chain</span>
              <span className="font-bold text-foreground text-sm">Ethereum Sepolia (11155111)</span>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span className="flex items-center gap-1.5"><Terminal className="h-4 w-4 text-primary" /> HTTPS JSON-RPC Endpoint</span>
              <button
                onClick={() => copyCode(L2.rpcUrl, "rpc")}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground font-mono"
              >
                {copiedKey === "rpc" ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === "rpc" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-background border border-border font-mono text-xs text-foreground overflow-x-auto">
{L2.rpcUrl}
            </pre>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span className="flex items-center gap-1.5"><Globe className="h-4 w-4 text-primary" /> Block Explorer Endpoint</span>
              <button
                onClick={() => copyCode(L2.explorerUrl, "exp")}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground font-mono"
              >
                {copiedKey === "exp" ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === "exp" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-background border border-border font-mono text-xs text-foreground overflow-x-auto">
{L2.explorerUrl}
            </pre>
          </div>

          <h4 className="font-bold text-foreground text-sm pt-2">Canonical Smart Contract Registry:</h4>
          <div className="space-y-2 text-xs font-mono">
            <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
              <div>
                <span className="font-bold text-foreground block">AnonymousStakingVault (200k WORK Tier)</span>
                <span className="text-muted-foreground text-[11px]">0x398CDECB42fF83F4ff9C466f50Ce9bD5ecF8F27B</span>
              </div>
              <a href="https://explorer.workchain.website/address/0x398CDECB42fF83F4ff9C466f50Ce9bD5ecF8F27B" target="_blank" rel="noopener noreferrer" className="p-1.5 rounded hover:bg-muted text-primary">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
              <div>
                <span className="font-bold text-foreground block">WorkEscrowVault (Multi-Milestone Escrow)</span>
                <span className="text-muted-foreground text-[11px]">0xC491d958332037BB792400c10A0CD5EDAAe18062</span>
              </div>
              <a href="https://explorer.workchain.website/address/0xC491d958332037BB792400c10A0CD5EDAAe18062" target="_blank" rel="noopener noreferrer" className="p-1.5 rounded hover:bg-muted text-primary">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
              <div>
                <span className="font-bold text-foreground block">WorkNameService (.work Domains)</span>
                <span className="text-muted-foreground text-[11px]">0x7FB890779965F0131c31691060010A92492EC918</span>
              </div>
              <a href="https://explorer.workchain.website/address/0x7FB890779965F0131c31691060010A92492EC918" target="_blank" rel="noopener noreferrer" className="p-1.5 rounded hover:bg-muted text-primary">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
              <div>
                <span className="font-bold text-foreground block">WorkchainFaucet (Gasless 24h Drip)</span>
                <span className="text-muted-foreground text-[11px]">{FAUCET_ADDRESS}</span>
              </div>
              <a href={`https://explorer.workchain.website/address/${FAUCET_ADDRESS}`} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded hover:bg-muted text-primary">
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const filteredSections = SECTIONS.filter(
    (s) =>
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeDoc = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        
        {/* Clean Docs Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border pb-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
              <BookOpen className="h-3.5 w-3.5 text-primary" /> WorkChain Knowledge Base
            </div>
            <h1 className="font-display font-black text-3xl sm:text-5xl tracking-tight text-foreground">
              Protocol Documentation
            </h1>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
              Network specifications, smart contract addresses, non-custodial escrow mechanics, and dual-model staking architecture.
            </p>
          </div>

          {/* Clean Search Bar */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documentation..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-foreground transition"
            />
          </div>
        </div>

        {/* Documentation Layout Grid */}
        <div className="grid lg:grid-cols-[280px_1fr] gap-8 items-start">
          
          {/* Sidebar Navigation */}
          <aside className="space-y-4 bg-card/60 border border-border rounded-2xl p-3.5 sticky top-24 shadow-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-2">
              Chapters
            </div>
            <nav className="space-y-1">
              {filteredSections.map((sec) => {
                const isActive = sec.id === activeSection;
                return (
                  <button
                    key={sec.id}
                    onClick={() => {
                      setActiveSection(sec.id);
                      if (typeof window !== "undefined") {
                        window.location.hash = sec.id;
                      }
                    }}
                    className={`w-full flex items-center justify-between text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? "bg-foreground text-background font-bold shadow-xs"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <span className="truncate">{sec.title}</span>
                    <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-background" : "text-muted-foreground"}`} />
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Article Content */}
          <main className="rounded-3xl border border-border bg-card p-6 sm:p-10 shadow-xs space-y-6">
            <div className="border-b border-border pb-6 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase text-primary font-mono">{activeDoc.category}</span>
                {activeDoc.badge && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted border border-border text-foreground">
                    {activeDoc.badge}
                  </span>
                )}
              </div>
              <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-foreground">
                {activeDoc.title}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {activeDoc.description}
              </p>
            </div>

            <div className="pt-2">
              {activeDoc.content}
            </div>
          </main>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
