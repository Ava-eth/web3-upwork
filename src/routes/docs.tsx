import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Layers, Shield, Fingerprint, Coins, Navigation, Trophy, Lock,
  Search, ExternalLink, Copy, Check, ChevronRight, BookOpen,
  Terminal, ArrowRight, Code2, AlertTriangle, ShieldCheck, Zap, Sparkles,
  DollarSign, Clock, Users, Globe, CheckCircle2, MessageSquare, Briefcase, FileText,
  Server, Database, Scale, Plus, RefreshCw, Cpu
} from "lucide-react";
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
      { property: "og:image", content: "https://workchain.website/workchain-og-image.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:title", content: "Protocol Documentation & Network Architecture | WorkChain" },
      { name: "twitter:description", content: "Learn how WorkChain connects clients and freelancers with instant protected escrow, zero platform fees, and high-performance Layer 2 blockchain rails." },
      { name: "twitter:image", content: "https://workchain.website/workchain-og-image.png" },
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
          <div className="space-y-4">
            <div className="p-5 rounded-2xl border border-border bg-card/60 flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-sm">
                1
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Post or Browse Jobs</h4>
                <p className="text-xs text-muted-foreground">
                  Clients post bounties and projects in USD or crypto. Freelancers submit tailored proposals with their portfolio and turnaround estimates.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card/60 flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-sm">
                2
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Escrow Deposit Funded Upfront</h4>
                <p className="text-xs text-muted-foreground">
                  When a client hires, the agreed funds are deposited into an on-chain smart escrow contract. The freelancer knows 100% that payment is locked and ready.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card/60 flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-sm">
                3
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Work &amp; Milestone Deliveries</h4>
                <p className="text-xs text-muted-foreground">
                  Communicate in the encrypted workspace room, submit deliverables, and track milestones in real time.
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card/60 flex items-start gap-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-sm">
                4
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-foreground text-sm">Approve &amp; Instant Release</h4>
                <p className="text-xs text-muted-foreground">
                  Upon completion, the client approves the milestone and funds transfer directly into the freelancer's wallet instantly with zero commission deductions.
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "network-architecture",
      category: "2. Network Architecture",
      title: "Network Architecture & Layer Stack",
      badge: "L2 OP Stack",
      description: "Comprehensive technical specifications of the WorkChain Layer 2 OP Stack rollup, multi-chain settlement rails, and cross-chain messaging architecture.",
      content: (
        <div className="space-y-8 text-sm text-muted-foreground leading-relaxed">
          <div>
            <h3 className="font-display font-bold text-lg text-foreground mb-3">Modular 4-Layer Rollup Stack</h3>
            <p className="text-xs text-muted-foreground leading-relaxed mb-6">
              WorkChain is built as a custom-gas-token (CGT) Layer 2 rollup powered by the OP Stack. The network separates execution, identity, and escrow logic from external settlement liquidity.
            </p>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-border bg-card/70 p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Server className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">WorkChain L2 (OP Stack)</h4>
                    <span className="text-[10px] font-mono text-primary font-bold">Execution &amp; State</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  High-throughput, low-latency execution environment for identity, reputation, job postings, escrow coordination, and dispute resolution. Native gas token: <strong>WORK</strong>.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card/70 p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <Database className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">Multi-Chain Settlement</h4>
                    <span className="text-[10px] font-mono text-emerald-600 font-bold">Liquidity Rails</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Ethereum, Base, BNB Chain, Avalanche, Polygon, and Solana. Escrow contracts are deployed natively on each chain — funds never leave the chain they were deposited on.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card/70 p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600">
                    <Globe className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">Cross-Chain Messaging</h4>
                    <span className="text-[10px] font-mono text-blue-600 font-bold">Interoperability</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  WorkChain coordinates external settlement escrows via Chainlink CCIP, LayerZero, and Wormhole, instructing funds release upon milestone verification.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card/70 p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground text-sm">Ethereum L1 Settlement</h4>
                    <span className="text-[10px] font-mono text-purple-600 font-bold">Security &amp; Finality</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  WorkChain batches and posts state roots to Ethereum (Sepolia for testnet, Mainnet for production), inheriting Ethereum's robust decentralization and security guarantees.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-lg text-foreground mb-3">Core Architectural Decisions</h3>
            <div className="space-y-3">
              {[
                {
                  title: "Chain-Neutral Settlement",
                  desc: "Workers and clients never need to acquire WORK or bridge funds to receive payment. They transact in their preferred stablecoins (USDC, USDT) on their native chain."
                },
                {
                  title: "Native WORK Gas Metering",
                  desc: "Every L2 state change is metered natively in WORK. The platform operates a relayer subsidy pool to sponsor gasless onboarding for Web2 users."
                },
                {
                  title: "Portable, Sovereign WNS Identity",
                  desc: "Identity and reputation records are anchored to .work sovereign name contracts, allowing professionals to own their verifiable review history permanently."
                },
                {
                  title: "Zero Native Platform Cut",
                  desc: "0% protocol commission on WorkChain native settlement. Transparent, disclosed fee percentages for external bridge liquidity."
                },
                {
                  title: "Staking-Redistributed Application Bonds",
                  desc: "Anti-spam application bonds are non-refundable to prevent proposal bots, but 50% of bond revenue is distributed back to WORK staking pool participants."
                }
              ].map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-border bg-muted/30 flex items-start gap-3">
                  <Scale className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-foreground text-xs">{item.title}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display font-bold text-lg text-foreground mb-3">Escrow State Machine</h3>
            <p className="text-xs text-muted-foreground mb-4">
              All jobs and milestones transition through deterministic smart contract states with cryptographic attestation proofs:
            </p>
            <div className="overflow-x-auto rounded-2xl border border-border">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-muted/60 text-foreground font-bold">
                  <tr>
                    <th className="p-3 border-b border-border">State</th>
                    <th className="p-3 border-b border-border">Trigger Event</th>
                    <th className="p-3 border-b border-border">Next Transition</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-mono text-[11px]">
                  <tr>
                    <td className="p-3 font-bold text-foreground">Created</td>
                    <td className="p-3 text-muted-foreground">Client posts job / milestone specifications</td>
                    <td className="p-3 text-primary">Funded</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-foreground">Funded</td>
                    <td className="p-3 text-muted-foreground">Client locks funds in on-chain vault</td>
                    <td className="p-3 text-primary">Open for applications</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-foreground">Applied</td>
                    <td className="p-3 text-muted-foreground">Freelancer stakes bond and submits bid</td>
                    <td className="p-3 text-primary">Awaiting selection</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-foreground">In Progress</td>
                    <td className="p-3 text-muted-foreground">Client hires and authorizes work start</td>
                    <td className="p-3 text-primary">Submitted / Cancelled</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-foreground">Submitted</td>
                    <td className="p-3 text-muted-foreground">Freelancer signs work-complete attestation</td>
                    <td className="p-3 text-primary">Approved / Rejected / Timed Out</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-emerald-600">Approved</td>
                    <td className="p-3 text-muted-foreground">Client approves deliverable</td>
                    <td className="p-3 text-emerald-600 font-bold">Released (Instant Payout)</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-amber-600">Appeal Opened</td>
                    <td className="p-3 text-muted-foreground">Deliverable dispute or non-response timeout</td>
                    <td className="p-3 text-amber-600">Reviewer Quorum Decision</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-bold text-foreground">Resolved</td>
                    <td className="p-3 text-muted-foreground">Decentralized arbitration consensus reached</td>
                    <td className="p-3 text-foreground">Released or Refunded</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "wallets-and-payments",
      category: "1. Getting Started",
      title: "Wallets & Multi-Chain Payments",
      badge: "Payments",
      description: "How to connect with MetaMask, Coinbase Wallet, WalletConnect, or pay directly with standard Credit/Debit cards.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            WorkChain makes blockchain seamless. You don't need complicated crypto knowledge to start getting paid or posting jobs.
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-2">
              <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" /> Supported Crypto Wallets
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Connect seamlessly with MetaMask, Coinbase Wallet, Phantom, Rainbow, Rabby, or any WalletConnect v2 mobile wallet app.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-2">
              <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-emerald-600" /> Fiat Onramp (Cards &amp; Apple Pay)
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Clients can fund escrow contracts using Visa, Mastercard, Google Pay, or Apple Pay. Funds are converted into stable value on-chain automatically.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "human-kyc",
      category: "1. Getting Started",
      title: "WorkChain Human ID Verification",
      badge: "Trust & Safety",
      description: "Sovereign sybil-resistance and bot protection ensuring real professionals and verified clients.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            To prevent proposal spam and ensure complete marketplace safety, WorkChain supports decentralized ID verification.
          </p>

          <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-3">
            <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Verified Human Badge
            </h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Complete a quick 60-second face liveness check. A zero-knowledge cryptographic credential is bound to your address. No sensitive government documents or personal data are stored publicly.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "pro-membership",
      category: "1. Getting Started",
      title: "WorkChain Pro & WNS Sovereign Usernames",
      badge: "Identity",
      description: "Claim your .work web3 username and unlock zero platform fee boosts.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            Say goodbye to clunky 42-character wallet addresses like <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">0x8Df0...5B432</code>. With <strong>WorkChain Name Service (WNS)</strong>, you can own a permanent human-readable identity like <code className="text-xs font-mono bg-primary/10 text-primary font-bold px-1.5 py-0.5 rounded">alex.work</code>.
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-2">
              <h4 className="font-bold text-foreground text-sm">Permanent Sovereign Identity</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your <code className="text-xs font-mono text-primary">.work</code> name functions as your profile URL, payment address, and cross-chain portfolio anchor.
              </p>
            </div>

            <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-2">
              <h4 className="font-bold text-foreground text-sm">Pro Status &amp; Highlighted Bids</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Pro members receive top placement on job applications, early access to premium bounties, and specialized profile customization tools.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "errands",
      category: "1. Getting Started",
      title: "Real-World Errands & Physical Tasks",
      badge: "Local Gigs",
      description: "Post and fulfill physical, on-the-ground tasks with location-based verification and instant escrow payment release.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            WorkChain isn't just for digital software and design work. With our <strong>Physical Errands Engine</strong>, clients can post on-the-ground tasks (deliveries, item inspections, local photography, hardware pickups).
          </p>
          <div className="p-5 rounded-2xl border border-border bg-card/60 space-y-2">
            <h4 className="font-bold text-foreground text-sm">Location-Verified Deliveries</h4>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Errand runners complete tasks, upload timestamped photo proofs, and receive instant on-chain release once confirmed.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "developer-specs",
      category: "2. Network Architecture",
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
                <span className="font-bold text-foreground block">Official Testnet Faucet</span>
                <span className="text-muted-foreground text-[11px]">{FAUCET_ADDRESS}</span>
              </div>
              <button onClick={() => copyCode(FAUCET_ADDRESS, "faucet")} className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground">
                {copiedKey === "faucet" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>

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
              Documentation &amp; Network Specs
            </h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
              Everything you need to know about hiring, escrow protection, sovereign WNS names, and Layer 2 network architecture.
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
        <div className="grid lg:grid-cols-[300px_1fr] gap-8 items-start">
          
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
                    onClick={() => {
                      setActiveSection(sec.id);
                      if (typeof window !== "undefined") {
                        window.location.hash = sec.id;
                      }
                    }}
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
