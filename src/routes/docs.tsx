import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Layers, Shield, Fingerprint, Coins, Navigation, Trophy, Lock,
  Search, ExternalLink, Copy, Check, ChevronRight, BookOpen,
  Terminal, ArrowRight, Code2, AlertTriangle, ShieldCheck, Zap, Sparkles,
  DollarSign, Clock, Users, Globe, CheckCircle2, MessageSquare, Briefcase, FileText
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { toast } from "sonner";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Documentation & User Guide — WORK CHAIN" },
      {
        name: "description",
        content:
          "Official documentation and beginner guide for WORK CHAIN: Protected escrow payments, 0% platform commissions, sovereign WNS names, staking rewards, and blockchain network architecture and specifications.",
      },
      { property: "og:title", content: "Documentation & User Guide — WORK CHAIN" },
      {
        property: "og:description",
        content:
          "Learn how WorkChain connects clients and freelancers with instant protected escrow, zero platform fees, and real-world physical bounties.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://workchain.website/docs" },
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

  const copyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2000);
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

          <h3 className="text-base font-bold text-foreground pt-4">Comparison: WorkChain vs. Legacy Web2 Freelance Sites</h3>
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-muted/60 text-foreground font-bold">
                <tr>
                  <th className="p-3 border-b border-border">Feature</th>
                  <th className="p-3 border-b border-border text-primary font-bold">WorkChain</th>
                  <th className="p-3 border-b border-border text-muted-foreground">Upwork / Fiverr</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="p-3 font-semibold text-foreground">Freelancer Fee</td>
                  <td className="p-3 text-emerald-600 font-bold">0% (Keep everything)</td>
                  <td className="p-3 text-destructive">10% - 20% commission</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-foreground">Payout Delay</td>
                  <td className="p-3 text-emerald-600 font-bold">Instant (Sub-second)</td>
                  <td className="p-3 text-destructive">5 to 14 days holding period</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-foreground">Payment Protection</td>
                  <td className="p-3 text-foreground font-semibold">On-Chain Smart Escrow</td>
                  <td className="p-3 text-muted-foreground">Centralized company discretion</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-foreground">Account Ownership</td>
                  <td className="p-3 text-foreground font-semibold">Sovereign Wallet &amp; .work Name</td>
                  <td className="p-3 text-destructive">Can be banned or frozen arbitrarily</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-foreground">Payment Methods</td>
                  <td className="p-3 text-foreground font-semibold">USDC, WORK Token, Visa, Mastercard, Apple Pay</td>
                  <td className="p-3 text-muted-foreground">Bank wire, PayPal only</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      ),
    },
    {
      id: "how-it-works",
      category: "1. Getting Started",
      title: "How WorkChain Works (Simple 4-Step Guide)",
      badge: "Core Workflow",
      description: "A clear breakdown of how clients hire and how freelancers get paid safely on the platform.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <div className="space-y-6">
            <div className="flex gap-4 items-start p-4 rounded-2xl border border-border bg-card/40">
              <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0">
                1
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Step 1: Client Posts a Job &amp; Funds Escrow</h4>
                <p className="text-xs text-muted-foreground">
                  The client describes the project, sets milestones or a fixed budget, and deposits the funds into the on-chain Escrow Smart Vault. This guarantees to applicants that the budget is real and locked.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start p-4 rounded-2xl border border-border bg-card/40">
              <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0">
                2
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Step 2: Freelancers Apply &amp; Interview</h4>
                <p className="text-xs text-muted-foreground">
                  Qualified freelancers review the job details and submit a proposal. The client reviews candidate portfolios and starts a private, encrypted chat to interview candidates and align on scope.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start p-4 rounded-2xl border border-border bg-card/40">
              <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0">
                3
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Step 3: Work Execution &amp; Milestone Delivery</h4>
                <p className="text-xs text-muted-foreground">
                  Once hired, the freelancer begins work. Deliverables (files, code, documents, or video proofs for physical errands) are submitted through the Contract Room.
                </p>
              </div>
            </div>

            <div className="flex gap-4 items-start p-4 rounded-2xl border border-border bg-card/40">
              <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0">
                4
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Step 4: Review &amp; Instant 1-Click Payout</h4>
                <p className="text-xs text-muted-foreground">
                  The client reviews the completed work and clicks &quot;Release Payment&quot;. Funds immediately transfer from the escrow vault directly into the freelancer&apos;s wallet with near-zero network fees.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-2">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
              <AlertTriangle className="h-4 w-4 shrink-0" /> What happens if there is a dispute?
            </div>
            <p className="text-xs text-muted-foreground">
              WorkChain escrow includes a built-in response window (default 14 days). If a client is inactive after work submission, funds auto-release to the freelancer. If an issue arises, either party can trigger the decentralized Fair Appeal procedure.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "wallets-and-payments",
      category: "2. Identity & Payments",
      title: "Wallets, Card Payments & .work Names",
      badge: "No Bank Required",
      description: "How to connect, pay with credit card or crypto, and secure your sovereign username.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <h3 className="text-base font-bold text-foreground">1. Logging In</h3>
          <p>
            You don&apos;t need to remember passwords or submit invasive personal data just to browse. Simply connect your Web3 wallet (MetaMask, Rabby, Coinbase Wallet, Rainbow) or use our instant browser wallet.
          </p>

          <h3 className="text-base font-bold text-foreground pt-2">2. Paying with Visa, Mastercard or Apple Pay</h3>
          <p>
            Don&apos;t have crypto? No problem. Clients can fund escrow and top up their in-app wallet directly using standard <strong>Visa, Mastercard, Apple Pay, or Google Pay</strong> in 160+ countries through our integrated card on-ramp.
          </p>

          <h3 className="text-base font-bold text-foreground pt-2">3. Sovereign .work Usernames (WNS)</h3>
          <p>
            Replace long, confusing wallet numbers (like <code>0x8Df0...B432</code>) with a clean human username like <strong><code>alex.work</code></strong> or <strong><code>studio.work</code></strong>. Your .work domain is an on-chain identity asset that stores your verified reputation, portfolio, and contact details across the entire network.
          </p>
          <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
            <span className="font-mono text-xs text-foreground">Register your username on the WNS Identity Portal</span>
            <Link to="/dashboard/names" className="text-xs font-bold text-primary hover:underline">
              Mint .work Name →
            </Link>
          </div>

          <h3 className="text-base font-bold text-foreground pt-2">4. Privacy &amp; Anonymous Hiring</h3>
          <p>
            WorkChain fully supports anonymous clients and privacy-focused freelancers. If you prefer to keep your real-world identity private, you can operate entirely under your pseudonym or sovereign .work handle with client-side end-to-end encrypted messaging.
          </p>
        </div>
      ),
    },
    {
      id: "human-kyc",
      category: "2. Identity & Payments",
      title: "Trust & Verified Human Checkmark",
      badge: "Zero Bot Scams",
      description: "How the $1.00 human verification protects the platform from bots and grants verified badges.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            To prevent spam, fake job postings, and sybil bot farms without compromising user sovereignty, WorkChain utilizes a light <strong>$1.00 Human Verification</strong> check.
          </p>

          <div className="grid sm:grid-cols-2 gap-4 my-4">
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-2">
              <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> What You Receive
              </h4>
              <ul className="text-xs space-y-1.5 text-muted-foreground">
                <li>• <strong>Green Verified Checkmark</strong> displayed on your profile and proposals.</li>
                <li>• High trust ranking when clients filter candidates.</li>
                <li>• Unlocks eligibility for <strong>Pro Membership</strong> and <strong>Errand Posting</strong>.</li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-2">
              <h4 className="font-bold text-foreground text-sm flex items-center gap-1.5">
                <Shield className="h-4 w-4 text-primary" /> Privacy &amp; Decentralization
              </h4>
              <ul className="text-xs space-y-1.5 text-muted-foreground">
                <li>• Documents are encrypted and pinned to decentralized IPFS storage.</li>
                <li>• No central database selling your personal data to ad networks.</li>
                <li>• Fee is dynamically pegged to exactly $1.00 USD (paid in WORK).</li>
              </ul>
            </div>
          </div>

          <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
            <span className="text-xs text-foreground font-semibold">Ready to get verified?</span>
            <Link to="/dashboard/verification" className="text-xs font-bold text-primary hover:underline">
              Open Verification Center →
            </Link>
          </div>
        </div>
      ),
    },
    {
      id: "pro-membership",
      category: "3. Pro & Staking Economics",
      title: "Pro Membership & Staker Rewards",
      badge: "Stake WORK Token",
      description: "Unlock premium perks, priority job placement, and earn passive yield from platform activity.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            Pro Membership on WorkChain is not an expensive monthly subscription. Instead, it is activated by <strong>staking WORK tokens</strong> and completing human verification. Stakers maintain full custody of their staked assets. If you ever unstake, your tokens return to your wallet.
          </p>

          <h4 className="font-bold text-foreground text-sm">Exclusive Pro Perks:</h4>
          <div className="grid sm:grid-cols-2 gap-3 my-2">
            <div className="p-3 rounded-xl border border-border bg-card/50 space-y-1">
              <span className="font-bold text-foreground text-xs">👑 Gold Pro Crown Badge</span>
              <p className="text-[11px] text-muted-foreground">Stand out at the top of client candidate lists.</p>
            </div>
            <div className="p-3 rounded-xl border border-border bg-card/50 space-y-1">
              <span className="font-bold text-foreground text-xs">⚡ Post Physical Errands</span>
              <p className="text-[11px] text-muted-foreground">Full access to create local real-world errands and tasks.</p>
            </div>
            <div className="p-3 rounded-xl border border-border bg-card/50 space-y-1">
              <span className="font-bold text-foreground text-xs">🎯 Zero Proposal Deductions</span>
              <p className="text-[11px] text-muted-foreground">Apply to unlimited jobs with priority client delivery.</p>
            </div>
            <div className="p-3 rounded-xl border border-border bg-card/50 space-y-1">
              <span className="font-bold text-foreground text-xs">💰 Share in Platform Staker Yield</span>
              <p className="text-[11px] text-muted-foreground">Earn a direct share of network fees collected across the ecosystem.</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border bg-muted/40 space-y-2">
            <h4 className="font-bold text-foreground text-xs">How Staker Yield Works</h4>
            <p className="text-xs text-muted-foreground">
              70% of network fees and operational revenues are automatically routed into the <strong>Staker Operations Pool</strong>. Active WORK stakers earn claimable WORK yield proportional to their staked balance.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "errands",
      category: "4. Real-World Errands",
      title: "Local Errands & Physical Bounties",
      badge: "Real-World Tasks",
      description: "On-demand local tasks, rapid physical deliveries, and hardware inspections protected by smart escrow.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            WorkChain extends beyond digital software services to physical, real-world tasks. Clients can post on-demand errands in any city worldwide with GPS coordinates and escrow rewards.
          </p>

          <h4 className="font-bold text-foreground text-sm">Common Errand Categories:</h4>
          <ul className="text-xs space-y-1.5 text-muted-foreground list-disc list-inside">
            <li><strong>Local Item Delivery &amp; Pickup</strong>: On-demand courier and package transfers.</li>
            <li><strong>Hardware &amp; Property Inspection</strong>: On-site verification, photography, and video reporting.</li>
            <li><strong>In-Person Assistance</strong>: Document drop-offs, queue standing, and event logistics.</li>
          </ul>

          <h4 className="font-bold text-foreground text-sm pt-2">Tamper-Proof Video &amp; GPS Delivery Proofs:</h4>
          <p className="text-xs text-muted-foreground">
            When completing an errand, the worker records video proof directly inside the WorkChain Contract Room. The video is hashed, pinned to IPFS, and timestamped on-chain as permanent cryptographic proof of task completion.
          </p>

          <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
            <span className="text-xs text-foreground font-semibold">Explore active local errands near you</span>
            <Link to="/errands" className="text-xs font-bold text-primary hover:underline">
              Open Errands Board →
            </Link>
          </div>
        </div>
      ),
    },
    {
      id: "developer-specs",
      category: "5. Technical Specifications",
      title: "Developer Hub & Blockchain Specifications",
      badge: "Chain ID 1114 / 202688",
      description: "Complete network parameters, RPC endpoints, smart contract addresses, and integration guides.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            WorkChain operates as a sovereign OP Stack optimistic rollup settling to Ethereum Sepolia. It uses the native <strong>WORK token</strong> as its gas execution asset, ensuring deterministic sub-second block times and sub-cent fees.
          </p>

          <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-3">
            <h4 className="font-mono text-xs uppercase font-bold text-foreground">Network Parameters</h4>
            <div className="grid sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground block text-[10px]">Network Name</span>
                <span className="font-bold text-foreground">Workchain Testnet</span>
              </div>
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground block text-[10px]">Chain ID</span>
                <span className="font-bold text-primary">1114 (0x45A)</span>
              </div>
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground block text-[10px]">Base Gas Token</span>
                <span className="font-bold text-foreground">WORK (18 Decimals)</span>
              </div>
              <div className="p-2.5 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground block text-[10px]">Settlement Layer</span>
                <span className="font-bold text-foreground">Ethereum Sepolia (L1)</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span className="flex items-center gap-1.5"><Terminal className="h-4 w-4 text-primary" /> Public RPC Endpoint</span>
              <button
                onClick={() => copyCode("https://rpc.workchain.website", "rpc")}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground font-mono"
              >
                {copiedKey === "rpc" ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === "rpc" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-background border border-border font-mono text-xs text-foreground overflow-x-auto">
https://rpc.workchain.website
            </pre>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-foreground">
              <span className="flex items-center gap-1.5"><Globe className="h-4 w-4 text-primary" /> Block Explorer</span>
              <button
                onClick={() => copyCode("https://explorer.workchain.website", "exp")}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground font-mono"
              >
                {copiedKey === "exp" ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                <span>{copiedKey === "exp" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <pre className="p-3 rounded-xl bg-background border border-border font-mono text-xs text-foreground overflow-x-auto">
https://explorer.workchain.website
            </pre>
          </div>

          <h4 className="font-bold text-foreground text-sm pt-2">Canonical Smart Contract Registry:</h4>
          <div className="space-y-2 text-xs font-mono">
            <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
              <div>
                <span className="font-bold text-foreground block">Protocol Treasury Vault</span>
                <span className="text-muted-foreground text-[11px]">0x8Df0934c360A534f720f9A1dbE2Cae780c05B432</span>
              </div>
              <button onClick={() => copyCode("0x8Df0934c360A534f720f9A1dbE2Cae780c05B432", "treasury")} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                {copiedKey === "treasury" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="p-3 rounded-xl border border-border bg-card/60 flex items-center justify-between">
              <div>
                <span className="font-bold text-foreground block">WNS Sovereign Name Registry</span>
                <span className="text-muted-foreground text-[11px]">0xC928e0e89F1267A5Bd7BF900536884441D4B8E30</span>
              </div>
              <button onClick={() => copyCode("0xC928e0e89F1267A5Bd7BF900536884441D4B8E30", "wns")} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                {copiedKey === "wns" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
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
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10">
        
        {/* Top Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6 mb-8">
          <div>

            <h1 className="mt-2 font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
              Documentation &amp; Guides
            </h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
              Everything you need to know about hiring, working, payment protection, .work usernames, and blockchain mechanics.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guides, escrow, RPC..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-card border border-border text-xs focus:outline-none focus:ring-1 focus:ring-primary shadow-xs"
            />
          </div>
        </div>

        {/* Documentation Layout Grid */}
        <div className="grid lg:grid-cols-[280px_1fr] gap-8 items-start">
          
          {/* Sidebar Navigation */}
          <aside className="space-y-6 bg-card border border-border rounded-2xl p-4 sticky top-24 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-2">
              Chapters &amp; Guides
            </div>
            <nav className="space-y-1">
              {filteredSections.map((sec) => {
                const isActive = sec.id === activeSection;
                return (
                  <button
                    key={sec.id}
                    onClick={() => setActiveSection(sec.id)}
                    className={`w-full flex items-center justify-between text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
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

            <div className="pt-4 border-t border-border space-y-2">
              <div className="text-[11px] font-bold text-foreground">Need quick help?</div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Have questions about a contract or escrow deposit?
              </p>
              <Link
                to="/dashboard/inbox"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-muted border border-border text-xs font-bold text-foreground hover:bg-muted/80 transition"
              >
                <MessageSquare className="h-3.5 w-3.5 text-primary" />
                <span>Open Support Room</span>
              </Link>
            </div>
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
