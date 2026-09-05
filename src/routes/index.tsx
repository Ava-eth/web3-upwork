import { useState, useEffect } from "react";
import { HostLink } from "@/components/host-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { 
  ZeroFeeIcon, EscrowVaultIcon, InstantSettlementIcon, L2RollupIcon, 
  WnsIdentityIcon, ErrandRadarIcon, WorkCoinIcon,
  CustomArrowRightIcon, CustomPlusIcon, CustomCheckIcon,
  CustomChevronRightIcon, CustomArrowUpRightIcon, CustomCheckCircleIcon
} from "@/components/icons/workchain-icons";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAccount } from "wagmi";
import { getProfile, shortAddress } from "@/lib/marketplace";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import { getPreferredWnsLabel, fullName } from "@/lib/wns";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WorkChain — The Sovereign Blockchain for Global Work" },
      { name: "description", content: "WorkChain is a purpose-built sovereign blockchain with a native freelance & labor marketplace embedded directly into its core protocol. Zero 20% platform commissions, upfront smart escrow protection, near-zero gas, and instant global payouts." },
      { name: "keywords", content: "WorkChain, Web3 freelance, crypto labor economy, smart contract escrow, zero fee marketplace, hire Solidity developers, crypto gig economy, WORK token, decentralized work, OP Stack" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "WorkChain" },
      { property: "og:title", content: "WorkChain — The Sovereign Blockchain for Global Work" },
      { property: "og:description", content: "A purpose-built blockchain with an embedded work marketplace: 0% platform commissions, protected smart contract escrow, instant payouts, and sovereign .work usernames." },
      { property: "og:url", content: "https://workchain.website/" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:creator", content: "@wrkchain" },
      { name: "twitter:title", content: "WorkChain — The Sovereign Blockchain for Global Work" },
      { name: "twitter:description", content: "A purpose-built blockchain with an embedded work marketplace: 0% platform commissions, protected smart contract escrow, instant payouts, and sovereign .work usernames." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          "name": "WorkChain Protocol",
          "operatingSystem": "Web3 / EVM",
          "applicationCategory": "BusinessApplication",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
          },
          "description": "Sovereign Layer 2 blockchain with an embedded decentralized freelance marketplace, 0% platform commissions, and smart contract escrow coordination."
        })
      }
    ]
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <ResponsiveLayout>
      <Hero />
      <ValueComparisonSection />
      <EscrowWorkflowDeepDive />
      <NetworkArchitecture />
      <Categories />
      <HowItWorks />
      <CTA />
    </ResponsiveLayout>
  );
}

function Hero() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const { address, isConnected } = useAccount();

  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: Boolean(mounted && isConnected && address),
  });

  const { data: stakingStatus } = useQuery({
    queryKey: ["abstract-staking-status", address],
    queryFn: () => getUserAbstractStakingStatus(address!),
    enabled: Boolean(mounted && isConnected && address),
  });

  let displayName = "";
  if (mounted && address) {
    try {
      const wnsLabel = getPreferredWnsLabel();
      displayName = wnsLabel ? fullName(wnsLabel) : profile?.wns_domain || profile?.display_name || shortAddress(address);
    } catch {
      displayName = shortAddress(address);
    }
  }

  const isUserLoggedIn = Boolean(mounted && isConnected && address);

  return (
    <section className="relative overflow-hidden pt-6 sm:pt-10 pb-16 sm:pb-24 border-b border-border/60">
      {/* Precision architectural grid background - classic & free of AI neon radial blobs */}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Editorial Headline & Actions */}
        <div className="lg:col-span-7 space-y-6">
          {/* OP Stack L2 Announcement Pill */}
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border/80 bg-card/60 backdrop-blur-md text-xs font-semibold text-foreground/90 shadow-xs active-press">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">OP Stack L2 Mainnet</span>
            <span className="text-border">·</span>
            <span className="text-foreground font-medium">Sub-Second Finality</span>
            <span className="text-border">·</span>
            <span className="font-mono text-emerald-500 font-bold">&lt;$0.001 Gas</span>
          </div>

          {isUserLoggedIn ? (
            <div className="space-y-4">
              <h1 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl tracking-tight text-foreground leading-[1.08]">
                Welcome back,<br />
                <span className="text-foreground/90 font-mono text-2xl sm:text-4xl lg:text-5xl">{displayName}</span>
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed font-normal">
                Your sovereign Web3 workspace is live. Fund milestones securely into verified smart escrow, collaborate with zero 20% platform tax, and withdraw instantly upon sign-off.
              </p>

              {/* Quick Action Matrix for Logged-In Users */}
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to="/post-job"
                  className="group inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-6 py-3.5 text-sm font-bold shadow-sm hover:bg-foreground/90 active-press transition-all duration-150"
                >
                  <CustomPlusIcon className="h-4 w-4" /> Post a Job (0% Fee)
                </Link>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/80 px-6 py-3.5 text-sm font-bold text-foreground hover:bg-muted active-press transition-all duration-150"
                >
                  Browse Open Gigs <CustomArrowRightIcon className="h-4 w-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-muted/40 px-5 py-3.5 text-sm font-bold text-foreground hover:bg-muted active-press transition-all duration-150"
                >
                  Open Workspace
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <h1 className="font-display font-extrabold text-4xl sm:text-6xl lg:text-7xl tracking-[-0.035em] text-foreground leading-[1.04]">
                The Sovereign Blockchain<br />
                <span className="text-foreground/80">Built For Global Work.</span>
              </h1>
              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed font-normal">
                WorkChain is a dedicated Layer 2 blockchain with an embedded freelance marketplace, on-chain escrow state machine, and sovereign <code className="font-mono text-xs px-1.5 py-0.5 rounded bg-muted text-foreground border border-border/80">.work</code> identities. Zero middleman cuts, zero payment holding delays.
              </p>

              {/* Primary Call-to-Actions */}
              <div className="pt-3 flex flex-wrap gap-3">
                <Link
                  to="/post-job"
                  className="group inline-flex items-center gap-2.5 rounded-xl bg-foreground text-background px-6 py-3.5 text-sm font-bold shadow-sm hover:bg-foreground/90 active-press transition-all duration-150"
                >
                  <span>Post a Job (0% Fee)</span>
                  <CustomArrowRightIcon className="h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/80 px-6 py-3.5 text-sm font-bold text-foreground hover:bg-muted active-press transition-all duration-150"
                >
                  Find Work &amp; Bounties
                </Link>
                <Link
                  to="/docs"
                  className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-muted/30 px-5 py-3.5 text-sm font-semibold text-muted-foreground hover:text-foreground active-press transition-all duration-150"
                >
                  Protocol Specs
                </Link>
              </div>
            </div>
          )}

          {/* Quick Metrics Bar - Crisp, Tabular, Impeccable */}
          <div className="pt-6 border-t border-border/60 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl border border-border/60 bg-card/40">
              <div className="font-mono text-base font-bold text-foreground tabular-nums">0.00%</div>
              <div className="text-[11px] text-muted-foreground font-medium mt-0.5">Platform Cut</div>
            </div>
            <div className="p-3.5 rounded-xl border border-border/60 bg-card/40">
              <div className="font-mono text-base font-bold text-emerald-500 tabular-nums">On-Chain</div>
              <div className="text-[11px] text-muted-foreground font-medium mt-0.5">Escrow Vault</div>
            </div>
            <div className="p-3.5 rounded-xl border border-border/60 bg-card/40">
              <div className="font-mono text-base font-bold text-foreground tabular-nums">&lt; $0.001</div>
              <div className="text-[11px] text-muted-foreground font-medium mt-0.5">WORK Gas Fee</div>
            </div>
            <div className="p-3.5 rounded-xl border border-border/60 bg-card/40">
              <div className="font-mono text-base font-bold text-foreground tabular-nums">1-Second</div>
              <div className="text-[11px] text-muted-foreground font-medium mt-0.5">Instant Payouts</div>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Escrow Simulator & Protocol Telemetry */}
        <div className="lg:col-span-5">
          <InteractiveEscrowSimulator />
        </div>
      </div>
    </section>
  );
}

/**
 * Interactive Escrow & Protocol State Simulator
 * Embodying the Emil Kowalski Design Engineering & Taste Skills:
 * Tactile, interactive, demonstrates real cryptographic state rather than static marketing copy.
 */
function InteractiveEscrowSimulator() {
  const [activeTab, setActiveTab] = useState<"escrow" | "telemetry">("escrow");
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<"client" | "freelancer">("client");

  const projectAmount = 2500;
  const legacyCut = 500; // 20% on Upwork
  const workChainCut = 0; // 0% on WorkChain
  const savings = legacyCut;

  return (
    <div className="rounded-2xl border border-border/80 bg-card/90 backdrop-blur-md shadow-xl overflow-hidden">
      {/* Widget Header with Tab Switcher */}
      <div className="flex items-center justify-between border-b border-border/70 px-4 py-3 bg-muted/30">
        <div className="flex items-center gap-1.5 p-0.5 rounded-lg bg-background border border-border/60">
          <button
            onClick={() => setActiveTab("escrow")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all active-press ${
              activeTab === "escrow"
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Escrow State Machine
          </button>
          <button
            onClick={() => setActiveTab("telemetry")}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all active-press ${
              activeTab === "telemetry"
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            L2 Telemetry
          </button>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-500 font-semibold">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>EVM TESTNET LIVE</span>
        </div>
      </div>

      {activeTab === "escrow" ? (
        <div className="p-5 space-y-5">
          {/* Role Toggle & Context */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider font-mono">
              SIMULATED WORKFLOW
            </span>
            <div className="flex items-center gap-1 text-xs bg-muted/60 p-1 rounded-lg border border-border/60">
              <button
                onClick={() => setRole("client")}
                className={`px-2.5 py-0.5 rounded-md font-medium transition-all ${
                  role === "client" ? "bg-card text-foreground shadow-xs font-bold" : "text-muted-foreground"
                }`}
              >
                Client View
              </button>
              <button
                onClick={() => setRole("freelancer")}
                className={`px-2.5 py-0.5 rounded-md font-medium transition-all ${
                  role === "freelancer" ? "bg-card text-foreground shadow-xs font-bold" : "text-muted-foreground"
                }`}
              >
                Freelancer View
              </button>
            </div>
          </div>

          {/* 3-Step Interactive State Stepper */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { num: 1 as const, title: "1. Lock Vault" },
              { num: 2 as const, title: "2. Deliver Work" },
              { num: 3 as const, title: "3. 1-Click Release" },
            ].map((s) => (
              <button
                key={s.num}
                onClick={() => setStep(s.num)}
                className={`p-2.5 rounded-xl border text-left transition-all active-press ${
                  step === s.num
                    ? "border-foreground/80 bg-foreground/5 shadow-xs"
                    : "border-border/60 bg-muted/20 hover:border-border text-muted-foreground"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold text-muted-foreground">0{s.num}</span>
                  {step > s.num ? (
                    <CustomCheckIcon className="h-3 w-3 text-emerald-500" />
                  ) : step === s.num ? (
                    <span className="h-2 w-2 rounded-full bg-foreground" />
                  ) : null}
                </div>
                <div className="mt-1 text-xs font-bold text-foreground truncate">{s.title}</div>
              </button>
            ))}
          </div>

          {/* Active Step Cryptographic Details Box */}
          <div className="rounded-xl border border-border/70 bg-background/80 p-4 space-y-3">
            {step === 1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-muted-foreground">Contract: EscrowVault.sol</span>
                  <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
                    FUNDS_LOCKED
                  </span>
                </div>
                <div className="text-sm font-semibold text-foreground">
                  {role === "client" 
                    ? "Deposit locked into audited EVM smart contract before work starts."
                    : "You can see the client's funds are verifiably locked before writing a single line of code."}
                </div>
                <div className="font-mono text-xs text-muted-foreground break-all bg-muted/40 p-2 rounded-lg border border-border/50">
                  tx_hash: 0x4f8a...92b1 (Milestone #1 locked: $2,500 USDC)
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-muted-foreground">Submission: IPFS Delivery</span>
                  <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-amber-500/10 text-amber-500 font-bold border border-amber-500/20">
                    UNDER_REVIEW
                  </span>
                </div>
                <div className="text-sm font-semibold text-foreground">
                  {role === "client"
                    ? "Freelancer submits project deliverables with immutable cryptographic hash."
                    : "Deliver work safely. The client has 7 days to review or request revisions before auto-settle."}
                </div>
                <div className="font-mono text-xs text-muted-foreground break-all bg-muted/40 p-2 rounded-lg border border-border/50">
                  cid: ipfs://bafybeic...78a0 (Encrypted commit proof)
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-muted-foreground">Settlement: Instant Transfer</span>
                  <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-emerald-500/10 text-emerald-500 font-bold border border-emerald-500/20">
                    SETTLED_IN_1S
                  </span>
                </div>
                <div className="text-sm font-semibold text-foreground">
                  Client approves with 1 click. Full $2,500 USDC is transferred to freelancer wallet in &lt;1 second.
                </div>
                <div className="font-mono text-xs text-emerald-500 bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/20">
                  Zero commission deducted: Freelancer receives 100.00% ($2,500.00)
                </div>
              </div>
            )}
          </div>

          {/* Economic Comparison Pill */}
          <div className="p-3.5 rounded-xl border border-border/60 bg-muted/20 flex items-center justify-between text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Legacy Upwork / Fiverr 20% Tax</span>
              <span className="font-mono font-bold text-red-500">-${legacyCut}.00 USD lost</span>
            </div>
            <div className="text-right">
              <span className="text-muted-foreground block text-[11px]">WorkChain Sovereign Escrow</span>
              <span className="font-mono font-bold text-emerald-500">+$0.00 Fee (Save ${savings})</span>
            </div>
          </div>

          {/* Interactive Stepper Button */}
          <button
            onClick={() => setStep((prev) => (prev === 3 ? 1 : ((prev + 1) as 1 | 2 | 3)))}
            className="w-full py-2.5 rounded-xl bg-foreground text-background text-xs font-bold hover:bg-foreground/90 active-press transition flex items-center justify-center gap-1.5"
          >
            <span>{step === 3 ? "Reset Escrow Simulation" : "Simulate Next State"}</span>
            <CustomChevronRightIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        /* Telemetry Tab: Authentic Technical Rigor */
        <div className="p-5 space-y-4 font-mono text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-background border border-border/70">
              <span className="text-muted-foreground text-[10px] block uppercase">Network Rollup</span>
              <span className="font-bold text-foreground text-sm">OP Stack Bedrock</span>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border/70">
              <span className="text-muted-foreground text-[10px] block uppercase">Chain ID</span>
              <span className="font-bold text-foreground text-sm">1114 (0x45A)</span>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border/70">
              <span className="text-muted-foreground text-[10px] block uppercase">Native Gas Token</span>
              <span className="font-bold text-foreground text-sm">WORK (18 Dec)</span>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border/70">
              <span className="text-muted-foreground text-[10px] block uppercase">Avg Transaction Gas</span>
              <span className="font-bold text-emerald-500 text-sm">&lt; $0.0008</span>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border/70">
              <span className="text-muted-foreground text-[10px] block uppercase">Block Confirmation</span>
              <span className="font-bold text-foreground text-sm">1.0s Sub-Second</span>
            </div>
            <div className="p-3 rounded-xl bg-background border border-border/70">
              <span className="text-muted-foreground text-[10px] block uppercase">Platform Fee Engine</span>
              <span className="font-bold text-emerald-500 text-sm">0.00% Immutable</span>
            </div>
          </div>

          <div className="pt-2 border-t border-border/60 space-y-2">
            <div className="flex items-center justify-between text-muted-foreground text-[11px]">
              <span>Settlement Assets</span>
              <span className="text-foreground font-semibold">USDC · WORK · USDT · Card</span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground text-[11px]">
              <span>Identity Standard</span>
              <span className="text-foreground font-semibold">WNS (.work) On-Chain Registry</span>
            </div>
          </div>

          <a
            href="https://explorer.workchain.website"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl border border-border bg-muted/40 hover:bg-muted text-foreground text-xs font-bold transition active-press"
          >
            <span>View Live Blockscout Explorer</span>
            <CustomArrowUpRightIcon className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}

/**
 * Value Comparison Section: Clear, Grounded Substance over Generic AI Bento Grids
 */
function ValueComparisonSection() {
  const comparisonItems = [
    {
      feature: "Platform Commission",
      legacy: "10% to 20% deducted from every project",
      workchain: "0.00% permanently coded in protocol",
      highlight: true,
    },
    {
      feature: "Escrow Custody",
      legacy: "Corporate bank account with frozen dispute risks",
      workchain: "Non-custodial smart contracts on OP Stack L2",
      highlight: false,
    },
    {
      feature: "Payout Speed",
      legacy: "5 to 14 business days standard clearing",
      workchain: "Instant (<1 second) direct to wallet",
      highlight: true,
    },
    {
      feature: "Reputation & Profile",
      legacy: "Platform-owned (can be banned or deleted)",
      workchain: "Sovereign .work name owned by your private key",
      highlight: false,
    },
    {
      feature: "Payment Flexibility",
      legacy: "High-FX wire transfer and credit card chargebacks",
      workchain: "USDC, WORK token, USDT, Apple Pay & Visa",
      highlight: false,
    },
  ];

  return (
    <section className="py-16 sm:py-24 border-b border-border/60 bg-muted/15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl space-y-3">
          <div className="font-mono text-xs font-bold text-muted-foreground uppercase tracking-wider">
            MIDDLEMAN EXTINCTION
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-4xl md:text-5xl tracking-tight text-foreground">
            Why Sovereign Escrow Beats Legacy Middlemen
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Centralized freelance portals extract over $1.5 billion annually in arbitrary fees and take weeks to clear payments. WorkChain eliminates the intermediary completely.
          </p>
        </div>

        {/* Impeccable Comparison Table */}
        <div className="mt-10 overflow-x-auto rounded-2xl border border-border/80 bg-card shadow-xs">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border/70 bg-muted/40 font-mono text-xs text-muted-foreground">
                <th className="py-3.5 px-5 font-bold uppercase tracking-wider">Feature</th>
                <th className="py-3.5 px-5 font-bold uppercase tracking-wider">Legacy Platforms (Upwork/Fiverr)</th>
                <th className="py-3.5 px-5 font-bold uppercase tracking-wider text-foreground">WorkChain Protocol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {comparisonItems.map((item) => (
                <tr key={item.feature} className="hover:bg-muted/20 transition-colors">
                  <td className="py-4 px-5 font-bold text-foreground">{item.feature}</td>
                  <td className="py-4 px-5 text-muted-foreground">{item.legacy}</td>
                  <td className="py-4 px-5 font-semibold text-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <CustomCheckCircleIcon className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span>{item.workchain}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/**
 * Escrow Workflow Deep Dive Section
 */
function EscrowWorkflowDeepDive() {
  return (
    <section className="py-16 sm:py-24 border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="p-7 rounded-2xl border border-border/80 bg-card tactile-card space-y-4">
            <div className="h-10 w-10 rounded-xl bg-muted/70 flex items-center justify-center text-foreground border border-border/70">
              <ZeroFeeIcon className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-xl text-foreground">0% Platform Cut</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Freelancers retain 100% of their gross earnings. Clients post jobs without surprise 5% buyer processing commissions.
            </p>
          </div>

          <div className="p-7 rounded-2xl border border-border/80 bg-card tactile-card space-y-4">
            <div className="h-10 w-10 rounded-xl bg-muted/70 flex items-center justify-center text-foreground border border-border/70">
              <EscrowVaultIcon className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-xl text-foreground">Upfront Smart Escrow</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every milestone is deposited into an immutable EVM Escrow Vault. Freelancers execute with certainty that funds are guaranteed.
            </p>
          </div>

          <div className="p-7 rounded-2xl border border-border/80 bg-card tactile-card space-y-4">
            <div className="h-10 w-10 rounded-xl bg-muted/70 flex items-center justify-center text-foreground border border-border/70">
              <InstantSettlementIcon className="h-5 w-5" />
            </div>
            <h3 className="font-bold text-xl text-foreground">Instant Global Payouts</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Upon 1-click milestone approval, funds settle to the freelancer's wallet in less than one second with near-zero gas.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function NetworkArchitecture() {
  const layers = [
    {
      icon: L2RollupIcon,
      title: "WorkChain OP Stack L2",
      desc: "Optimistic rollup executing escrow logic, verifiable credentials, and dispute coordination with sub-cent gas fees and 1-second blocks.",
    },
    {
      icon: WorkCoinIcon,
      title: "Multi-Asset Settlement",
      desc: "Accept milestone payments in USDC, WORK token, or top up with standard Visa, Mastercard, Apple Pay and Google Pay.",
    },
    {
      icon: WnsIdentityIcon,
      title: "Sovereign .work Names",
      desc: "Decentralized identifiers that store verified reviews, completed contracts, and skill credentials permanently on-chain.",
    },
    {
      icon: ErrandRadarIcon,
      title: "Physical Errands & Bounties",
      desc: "Extend beyond code and design to real-world inspections and local deliveries protected by escrow and cryptographic proof of delivery.",
    },
  ];

  return (
    <section className="py-16 sm:py-24 border-b border-border/60 bg-muted/15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="max-w-3xl space-y-3">
          <div className="font-mono text-xs font-bold text-muted-foreground uppercase tracking-wider">
            PROTOCOL INFRASTRUCTURE
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-4xl md:text-5xl tracking-tight text-foreground">
            Cryptographic Coordination. Unstoppable Settlement.
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Your reputation, job history, and earnings are controlled by your private keys—not a centralized corporation that can shut you down.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {layers.map((l) => (
            <div
              key={l.title}
              className="rounded-2xl border border-border/80 bg-card p-6 sm:p-7 tactile-card"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border/80 bg-muted/70 text-foreground">
                <l.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-bold text-lg sm:text-xl text-foreground">{l.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{l.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/docs"
            className="inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-6 py-3 text-sm font-bold shadow-xs hover:bg-foreground/90 active-press transition"
          >
            Read Protocol Docs <CustomArrowRightIcon className="h-4 w-4" />
          </Link>
          <Link
            to="/docs"
            hash="network-architecture"
            className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card px-6 py-3 text-sm font-bold text-foreground hover:bg-muted active-press transition"
          >
            Network Architecture Specs
          </Link>
        </div>
      </div>
    </section>
  );
}

function Categories() {
  const { data: stats } = useQuery({
    queryKey: ['job-category-stats'],
    queryFn: async () => {
      const { data: jobs } = await supabase.from('jobs').select('tags');
      const counts: Record<string, number> = {};
      jobs?.forEach((job: { tags: string[] | null }) => {
        (job.tags || []).forEach((tag) => {
          const key = tag.toLowerCase();
          counts[key] = (counts[key] || 0) + 1;
        });
      });
      return counts;
    }
  });

  const cats = [
    { title: "Smart Contract Dev", desc: "Solidity, Rust, Cairo, Move", category: "engineering" },
    { title: "Frontend & dApps", desc: "React, Wagmi, Viem, Next.js", category: "frontend" },
    { title: "Security & Audits", desc: "Smart contract auditors & fuzzing", category: "security" },
    { title: "Local Errands & Tasks", desc: "Physical deliveries & inspections", category: "errands" },
    { title: "Design & UI/UX", desc: "Brand, product design, 3D assets", category: "design" },
    { title: "Content & Marketing", desc: "Technical writers & strategists", category: "marketing" },
    { title: "Community & Growth", desc: "Moderators, KOLs, event leads", category: "community" },
    { title: "Infrastructure & DevOps", desc: "Nodes, indexers, RPC, MEV", category: "infrastructure" },
  ];

  return (
    <section className="py-16 sm:py-24 border-b border-border/60">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="font-mono text-xs font-bold text-muted-foreground uppercase tracking-wider">
              MARKETPLACE SECTORS
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl md:text-5xl tracking-tight text-foreground">
              Explore Open Categories
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              From cryptographic smart contract engineering to physical local errands and hardware bounties.
            </p>
          </div>
          <Link to="/jobs" className="text-sm font-bold text-foreground hover:underline flex items-center gap-1 active-press">
            <span>View All Open Positions</span>
            <CustomArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cats.map((c) => (
            <HostLink
              key={c.title}
              to="/jobs"
              className="group rounded-2xl border border-border/80 bg-card p-6 hover:border-foreground/40 tactile-card transition-all"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-base text-foreground">{c.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{c.desc}</p>
                </div>
                <CustomArrowRightIcon className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-all text-foreground group-hover:translate-x-0.5" />
              </div>
              <div className="mt-6 text-xs font-mono font-semibold text-foreground/80">
                {stats?.[c.category] || 0} {stats?.[c.category] === 1 ? 'opening' : 'openings'}
              </div>
            </HostLink>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      step: "01",
      title: "Client Posts & Funds Escrow",
      desc: "Client defines milestone requirements and locks the payment budget into the on-chain Escrow Vault contract.",
    },
    {
      step: "02",
      title: "Freelancer Delivers Milestone",
      desc: "Candidate delivers project assets with cryptographic proof. Work is reviewed under end-to-end encryption.",
    },
    {
      step: "03",
      title: "1-Click Instant Release",
      desc: "Client signs milestone approval. Funds transfer instantly to the freelancer's wallet with zero platform deductions.",
    },
  ];

  return (
    <section className="py-16 sm:py-24 border-b border-border/60 bg-muted/15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="font-mono text-xs font-bold text-muted-foreground uppercase tracking-wider">
            AUTOMATED EXECUTION
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-4xl md:text-5xl tracking-tight text-foreground">
            How WorkChain Protocol Operates
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            A three-step non-custodial workflow guaranteed by smart contracts on the OP Stack L2.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-border/80 bg-card p-6 sm:p-8 space-y-4 tactile-card"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-black text-foreground px-2 py-1 rounded bg-muted/60 border border-border/60">
                  STEP {s.step}
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              </div>
              <h3 className="font-bold text-lg text-foreground">{s.title}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center space-y-6">
        <h2 className="font-display font-extrabold text-3xl sm:text-5xl md:text-6xl tracking-tight text-foreground">
          Ready to work without middleman taxes?
        </h2>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
          Join the sovereign blockchain network for global talent. Lock your first project in escrow or start bidding with zero commission.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/post-job"
            className="rounded-xl bg-foreground text-background px-7 py-3.5 text-sm font-bold shadow-sm hover:bg-foreground/90 active-press transition"
          >
            Post a Job (0% Fee)
          </Link>
          <Link
            to="/jobs"
            className="rounded-xl border border-border/80 bg-card px-7 py-3.5 text-sm font-bold text-foreground hover:bg-muted active-press transition"
          >
            Find Work &amp; Gigs
          </Link>
        </div>
      </div>
    </section>
  );
}
