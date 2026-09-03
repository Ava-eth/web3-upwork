import { useState, useEffect } from "react";
import { HostLink } from "@/components/host-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { 
  ArrowRight, Wallet, Coins, Shield, BadgeCheck, FileText, Clock, Zap, 
  Globe, Scale, Server, Database, Layers, CheckCircle2, Plus, 
  Lock, DollarSign, Crown, Navigation, UserCheck, ShieldCheck, Users
} from "lucide-react";
import { 
  ZeroFeeIcon, EscrowVaultIcon, InstantSettlementIcon, L2RollupIcon, 
  WnsIdentityIcon, ErrandRadarIcon, WorkCoinIcon 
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
      { name: "keywords", content: "WorkChain, Web3 freelance, crypto labor economy, smart contract escrow, zero fee marketplace, hire Solidity developers, crypto gig economy, WORK token, decentralized work" },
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
      <ValueMatrix />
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
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/15),transparent_60%)]" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20 md:py-24 grid md:grid-cols-2 gap-8 sm:gap-12 items-center">
        <div>
          {/* Dynamic Headline Based on Connection */}
          {isUserLoggedIn ? (
            <div>
              <h1 className="font-display font-black text-3xl sm:text-5xl md:text-6xl leading-[1.05] tracking-tight text-foreground">
                Welcome back,<br />
                <span className="text-primary">{displayName}</span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                Your sovereign workspace is ready. Clients fund payments upfront into smart escrow, freelancers get paid instantly upon approval, and you keep 100% of your earnings.
              </p>

              {/* Connected Quick Action Grid */}
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/post-job"
                  className="inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-6 py-3 text-sm font-bold shadow-md hover:opacity-90 transition"
                >
                  <Plus className="h-4 w-4" /> Post a Job (0% Fee)
                </Link>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-bold hover:bg-muted transition"
                >
                  Browse Open Gigs <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary/10 text-primary border border-primary/30 px-5 py-3 text-sm font-bold hover:bg-primary/20 transition"
                >
                  Open My Workspace
                </Link>
              </div>
            </div>
          ) : (
            <div>
              <h1 className="font-display font-black text-3xl sm:text-5xl md:text-7xl leading-[1.02] tracking-tight text-foreground">
                The Blockchain<br />
                <span className="text-primary">Built For Work.</span>
              </h1>
              <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                WorkChain is a purpose-built blockchain with a decentralized freelance marketplace embedded directly into its core protocol. Protected smart escrow, near-zero gas, and zero 20% platform commissions.
              </p>

              {/* Public Actions */}
              <div className="mt-10 flex flex-wrap gap-3">
                <Link
                  to="/post-job"
                  className="inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-6 py-3.5 text-base font-bold shadow-md hover:opacity-90 transition"
                >
                  Post a Job <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3.5 text-base font-bold hover:bg-muted transition"
                >
                  Find Work &amp; Gigs
                </Link>
                <Link
                  to="/docs"
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3.5 text-sm font-bold text-muted-foreground hover:text-foreground transition"
                >
                  Read Docs
                </Link>
              </div>
            </div>
          )}

          {/* Quick Metrics Bar */}
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-border/80 text-xs">
            <div>
              <div className="font-bold text-foreground text-sm">0% Cut</div>
              <div className="text-muted-foreground text-[11px]">No Freelance Tax</div>
            </div>
            <div>
              <div className="font-bold text-emerald-600 text-sm">On-Chain Escrow</div>
              <div className="text-muted-foreground text-[11px]">Guaranteed Payouts</div>
            </div>
            <div>
              <div className="font-bold text-foreground text-sm">&lt; $0.001 Gas</div>
              <div className="text-muted-foreground text-[11px]">WORK Gas Token</div>
            </div>
            <div>
              <div className="font-bold text-foreground text-sm">Card &amp; Crypto</div>
              <div className="text-muted-foreground text-[11px]">Visa, MC, USDC</div>
            </div>
          </div>
        </div>

        {/* Right Info Box */}
        <div className="relative">
          <div className="rounded-3xl border border-border bg-card/80 backdrop-blur-sm shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">PROTOCOL STATUS</div>
              <div className="text-xs rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 px-2.5 py-0.5 font-bold flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>TESTNET LIVE</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-xl sm:text-2xl font-bold text-foreground">WorkChain Blockchain</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                A fast, decentralized blockchain network with native WORK gas, built-in smart escrow, and sovereign .work usernames.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground text-[10px] block">Chain ID</span>
                <span className="font-bold text-primary">1114 (0x45A)</span>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground text-[10px] block">Platform Fee</span>
                <span className="font-bold text-emerald-600">0.00%</span>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground text-[10px] block">Gas Token</span>
                <span className="font-bold text-foreground">WORK (18 Dec)</span>
              </div>
              <div className="p-3 rounded-xl bg-background border border-border">
                <span className="text-muted-foreground text-[10px] block">Block Time</span>
                <span className="font-bold text-foreground">Sub-Second</span>
              </div>
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Settlement assets:</span>
              <span className="font-bold text-foreground font-mono">USDC · WORK · USDT · Card</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ValueMatrix() {
  return (
    <section className="border-t border-border bg-muted/20 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h2 className="font-display font-black text-2xl sm:text-4xl md:text-5xl tracking-tight text-foreground">
            Built for Clients and Freelancers. Not Middlemen.
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Legacy freelance platforms take up to 20% of your hard-earned money and hold your payments for weeks. WorkChain operates on open smart contracts.
          </p>
        </div>

        <div className="mt-12 grid sm:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl border border-border bg-card shadow-xs space-y-3">
            <div className="p-3 w-fit rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/30">
              <ZeroFeeIcon className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg text-foreground">0% Platform Cut</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Freelancers receive 100% of their agreed project rate. Clients avoid surprise 5% processing charges. No hidden commissions.
            </p>
          </div>

          <div className="p-6 rounded-3xl border border-border bg-card shadow-xs space-y-3">
            <div className="p-3 w-fit rounded-2xl bg-primary/10 text-primary border border-primary/30">
              <EscrowVaultIcon className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg text-foreground">Upfront Protected Escrow</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Clients lock milestone payments into on-chain escrow before work starts. Freelancers deliver with confidence knowing funds are secured.
            </p>
          </div>

          <div className="p-6 rounded-3xl border border-border bg-card shadow-xs space-y-3">
            <div className="p-3 w-fit rounded-2xl bg-amber-500/10 text-amber-600 border border-amber-500/30">
              <InstantSettlementIcon className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg text-foreground">Instant Global Payouts</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Once work is approved, funds transfer directly to your wallet in seconds. No waiting 14 business days for traditional bank clearing.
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
      title: "WorkChain L2 Rollup",
      desc: "Decentralized network executing escrow contracts, identity, and dispute logic with sub-cent gas fees and sub-second confirmations.",
    },
    {
      icon: WorkCoinIcon,
      title: "Multi-Asset Settlement",
      desc: "Accept payments in USDC, WORK token, or top up with standard Visa, Mastercard, Apple Pay and Google Pay.",
    },
    {
      icon: WnsIdentityIcon,
      title: "Sovereign .work Names",
      desc: "Human-readable usernames that store your verified reviews, portfolio, and reputation permanently on-chain.",
    },
    {
      icon: ErrandRadarIcon,
      title: "Physical Errands & Bounties",
      desc: "Extend beyond digital tasks to real-world deliveries and local inspections protected by smart escrow and video proofs.",
    },
  ];

  return (
    <section className="relative overflow-hidden border-t border-border bg-surface text-surface-foreground">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
          <h2 className="font-display font-black text-2xl sm:text-4xl md:text-5xl tracking-tight">
            Decentralized Coordination. Unstoppable Settlement.
          </h2>
          <p className="mt-4 text-base sm:text-lg opacity-75 leading-relaxed">
            Your reputation, job history, and earnings are controlled by your private keys—not a centralized corporation that can shut you down.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {layers.map((l) => (
            <div
              key={l.title}
              className="rounded-2xl border border-current/15 bg-[color-mix(in_oklab,var(--surface-foreground)_6%,transparent)] p-6 sm:p-7 transition hover:-translate-y-0.5 hover:border-current/30"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-current/20 bg-[color-mix(in_oklab,var(--surface-foreground)_10%,transparent)]">
                <l.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-bold text-lg sm:text-xl">{l.title}</h3>
              <p className="mt-2 text-sm opacity-75 leading-relaxed">{l.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link
            to="/docs"
            className="inline-flex items-center gap-2 rounded-xl bg-surface-foreground text-surface px-6 py-3 text-sm font-bold hover:opacity-90 transition"
          >
            Read Protocol Docs <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/docs"
            hash="network-architecture"
            className="inline-flex items-center gap-2 rounded-xl border border-current/25 px-6 py-3 text-sm font-bold hover:bg-[color-mix(in_oklab,var(--surface-foreground)_10%,transparent)] transition"
          >
            Network Architecture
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
    <section className="border-t border-border py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display font-black text-2xl sm:text-4xl md:text-5xl tracking-tight">
              Explore Open Categories
            </h2>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              From digital software engineering to real-world local errands and physical bounties.
            </p>
          </div>
          <Link to="/jobs" className="text-sm font-bold text-primary hover:underline flex items-center gap-1">
            <span>View All Jobs</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cats.map((c) => (
            <HostLink
              key={c.title}
              to="/jobs"
              className="group rounded-2xl border border-border bg-card p-6 hover:border-primary/60 transition shadow-xs"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-base text-foreground">{c.title}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{c.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition text-primary" />
              </div>
              <div className="mt-6 text-xs font-semibold text-primary">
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
      icon: FileText,
      step: "01",
      title: "Client Posts & Funds Escrow",
      desc: "The client describes the project and deposits the budget into the on-chain Escrow Smart Vault. Funds are verified and locked.",
    },
    {
      icon: Users,
      step: "02",
      title: "Freelancers Apply & Interview",
      desc: "Qualified candidates submit proposals. Clients interview candidates via private end-to-end encrypted chat.",
    },
    {
      icon: CheckCircle2,
      step: "03",
      title: "Deliver & 1-Click Payout",
      desc: "Freelancer delivers the milestone deliverables. The client approves with 1-click, and funds transfer immediately.",
    },
  ];

  return (
    <section className="border-t border-border bg-muted/30 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <h2 className="font-display font-black text-2xl sm:text-4xl md:text-5xl tracking-tight text-foreground">
            How WorkChain Works
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            A simple, secure, and automated workflow protected by smart contracts on WorkChain.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((s) => (
            <div
              key={s.title}
              className="rounded-3xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20">
                  <s.icon className="h-6 w-6" />
                </div>
                <span className="font-mono text-xs font-black text-muted-foreground">{s.step}</span>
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
    <section className="border-t border-border py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center space-y-6">
        <h2 className="font-display font-black text-3xl sm:text-5xl md:text-6xl tracking-tight text-foreground">
          Ready to start working without middleman fees?
        </h2>
        <p className="text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
          Join the sovereign blockchain network for global talent. Post your project or start bidding on jobs today.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/post-job"
            className="rounded-xl bg-foreground text-background px-7 py-3.5 text-sm font-bold shadow-md hover:opacity-90 transition"
          >
            Post a Job (0% Fee)
          </Link>
          <Link
            to="/jobs"
            className="rounded-xl border border-border bg-card px-7 py-3.5 text-sm font-bold hover:bg-muted transition"
          >
            Find Work
          </Link>
        </div>
      </div>
    </section>
  );
}
