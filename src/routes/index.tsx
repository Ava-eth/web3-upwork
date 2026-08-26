import { HostLink } from "@/components/host-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Wallet, Coins, Shield, BadgeCheck, FileText, Clock, Zap, Globe, Scale, Server, Database, Layers } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WorkChain — Sovereign Network for the Web3 Labor Economy" },
      { name: "description", content: "WorkChain is a purpose-built sovereign OP Stack L2 for human contribution, reputation, and value exchange. The marketplace bootstraps the network: portable reputation, WORK-token gas, chain-neutral settlement, and on-chain escrow." },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "WorkChain" },
      { property: "og:title", content: "WorkChain — Sovereign Network for the Web3 Labor Economy" },
      { property: "og:description", content: "A sovereign OP Stack L2 for work: portable reputation, WORK-token gas, chain-neutral settlement, and on-chain escrow coordination." },
      { property: "og:url", content: "https://workchain.website/" },
      { property: "og:image", content: "https://workchain.website/og-image.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/og-image.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — Sovereign Network for the Web3 Labor Economy" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@workchain" },
      { name: "twitter:title", content: "WorkChain — Sovereign Network for the Web3 Labor Economy" },
      { name: "twitter:description", content: "A sovereign OP Stack L2 for work: portable reputation, WORK-token gas, chain-neutral settlement, and on-chain escrow coordination." },
      { name: "twitter:image", content: "https://workchain.website/og-image.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/" }],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <ResponsiveLayout>
      <Hero />
      <NetworkArchitecture />
      <Categories />
      <HowItWorks />
      <CTA />
    </ResponsiveLayout>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/15),transparent_60%)]" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-20 md:py-28 grid md:grid-cols-2 gap-8 sm:gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold">
            <BadgeCheck className="h-3.5 w-3.5" />
            Sovereign OP Stack L2 for Work
          </div>
          <h1 className="mt-6 font-display font-black text-3xl sm:text-5xl md:text-7xl leading-[1.02] tracking-tight">
            The chain for human<br />
            <span className="text-primary">contribution.</span>
          </h1>
          <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
            WorkChain is a purpose-built sovereign network for human contribution, reputation, and value exchange. 
            The marketplace is the flagship app that bootstraps the chain — portable reputation, WORK-token gas, 
            chain-neutral settlement, and on-chain escrow coordination.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/work-token"
              className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition"
            >
              Get WORK <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/network"
              className="inline-flex items-center gap-2 rounded-md border border-border px-6 py-3 text-base font-bold hover:bg-muted transition"
            >
              Network architecture
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2"><Zap className="h-4 w-4" /> WORK gas token</div>
            <div className="flex items-center gap-2"><Shield className="h-4 w-4" /> Portable reputation</div>
            <div className="flex items-center gap-2"><Globe className="h-4 w-4" /> Chain-neutral settlement</div>
            <div className="flex items-center gap-2"><Scale className="h-4 w-4" /> On-chain escrow</div>
          </div>
        </div>

        <div className="relative">
          <div className="rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-muted-foreground">NETWORK STATUS</div>
              <div className="text-xs rounded-full bg-success/10 text-success px-2 py-0.5 font-bold">TESTNET</div>
            </div>
            <h3 className="text-xl font-bold">WorkChain L2 — OP Stack</h3>
            <p className="text-sm text-muted-foreground">Settlement stays on Ethereum, Base, BNB Chain, Avalanche, or Solana. Coordination, identity, reputation, and escrow logic live on WorkChain.</p>
            <div className="flex flex-wrap gap-2">
              {["OP Stack", "Ethereum L1", "WORK Gas", "CCIP-ready"].map((t) => (
                <span key={t} className="text-xs rounded-full bg-muted px-2 py-1 font-medium">{t}</span>
              ))}
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div>
                <div className="text-2xl font-black">$0.002</div>
                <div className="text-xs text-muted-foreground">Planning WORK price</div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div>Native settlement</div>
                <div className="font-mono font-semibold text-foreground">Zero platform tax</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function NetworkArchitecture() {
  const layers = [
    {
      icon: Server,
      title: "WorkChain L2 (OP Stack)",
      desc: "Coordination, identity, reputation, escrow logic and dispute resolution. Native gas token: WORK. The sequencer starts centralized and decentralizes over time.",
    },
    {
      icon: Database,
      title: "Settlement chains",
      desc: "Ethereum, Base, BNB Chain, Avalanche and Solana. Escrow contracts are deployed natively on each chain — funds never leave the chain they were deposited on.",
    },
    {
      icon: Globe,
      title: "Cross-chain messaging",
      desc: "WorkChain instructs settlement-chain escrow contracts via CCIP, LayerZero or Wormhole. Solana is a dedicated workstream due to its non-EVM architecture.",
    },
    {
      icon: Shield,
      title: "Ethereum L1 settlement",
      desc: "WorkChain settles to Ethereum, inheriting its security and finality. The canonical bridge carries WORK gas movement, not day-to-day value transfer.",
    },
  ];

  const decisions = [
    ["Chain-neutral settlement", "Workers and clients never need to hold WORK to get paid. They use the chains and assets they already hold."],
    ["Native WORK gas", "Every WorkChain transaction is metered in WORK, with a treasury reserve covering backend-relayed actions."],
    ["Portable, wallet-owned reputation", "Identity is a persistent record with a rotatable controlling wallet — your track record survives a wallet change."],
    ["Transparent, single-line fees", "Zero platform tax on native settlement. One disclosed percentage externally. No stacked layers."],
    ["Bonds that return value", "Application bonds are non-refundable, but half is redistributed to WORK stakers instead of the platform."],
  ];

  return (
    <section className="relative overflow-hidden border-t border-border bg-surface text-surface-foreground">
      <div className="pointer-events-none absolute inset-0 opacity-70 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--surface-foreground)_14%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_right,color-mix(in_oklab,var(--surface-foreground)_10%,transparent),transparent_60%)]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-16 sm:py-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-current/20 px-3 py-1 text-xs font-semibold opacity-80">
            <Layers className="h-3.5 w-3.5" />
            Sovereign network architecture
          </div>
          <h2 className="mt-6 font-display font-black text-2xl sm:text-4xl md:text-5xl tracking-tight">
            Coordination on WorkChain. Settlement anywhere.
          </h2>
          <p className="mt-5 text-base sm:text-lg opacity-75 leading-relaxed">
            Identity, reputation, escrow logic and dispute resolution live on WorkChain. Settlement and coordination
            are deliberately separated, so workers and clients transact on the chains they already use.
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
              <h3 className="mt-6 font-bold text-lg sm:text-xl">{l.title}</h3>
              <p className="mt-2 text-sm opacity-75 leading-relaxed">{l.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 grid gap-x-10 gap-y-8 md:grid-cols-2">
          {decisions.map(([title, desc]) => (
            <div key={title} className="flex gap-4">
              <Scale className="mt-1 h-5 w-5 shrink-0 opacity-70" />
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1.5 text-sm opacity-70 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-wrap gap-3">
          <Link
            to="/network"
            className="inline-flex items-center gap-2 rounded-xl bg-surface-foreground text-surface px-6 py-3 text-sm font-bold hover:opacity-90 transition"
          >
            Full architecture <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/chain"
            className="inline-flex items-center gap-2 rounded-xl border border-current/25 px-6 py-3 text-sm font-bold hover:bg-[color-mix(in_oklab,var(--surface-foreground)_10%,transparent)] transition"
          >
            Chain status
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
    { title: "Frontend & dApps", desc: "React, wagmi, viem, Wallet SDKs", category: "frontend" },
    { title: "Security & Audits", desc: "Auditors, researchers, fuzzing", category: "security" },
    { title: "DAO Contributors", desc: "Governance, operations, treasury", category: "dao-operations" },
    { title: "Community & Growth", desc: "Managers, moderators, KOL campaigns", category: "community" },
    { title: "Content & Marketing", desc: "Writers, strategists, designers", category: "marketing" },
    { title: "Tokenomics & Research", desc: "Economists, cryptographers, AI/ML", category: "research" },
    { title: "Infrastructure & DevOps", desc: "Nodes, indexers, MEV, RPC", category: "infrastructure" },
  ];

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
        <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">All Web3 Work, One Platform</h2>
        <p className="mt-3 text-sm sm:text-base text-muted-foreground">From freelance gigs to full-time positions. From DAO roles to bug bounties.</p>
        <div className="mt-8 sm:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {cats.map((c) => (
            <HostLink
              key={c.title}
              to="/jobs"
              className="group rounded-xl border border-border bg-card p-6 hover:border-primary/60 transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-lg">{c.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{c.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition" />
              </div>
              <div className="mt-6 text-xs font-semibold text-primary">
                {stats?.[c.category] || 0} {stats?.[c.category] === 1 ? 'role' : 'roles'}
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
      state: "Created → Funded",
      title: "Client posts and funds",
      desc: "Scope and milestone criteria are stated up front, then payment is locked in escrow on the client's own settlement chain — Ethereum, Base, BNB Chain, Avalanche or Solana.",
    },
    {
      icon: Coins,
      state: "Applied",
      title: "Freelancer bonds and applies",
      desc: "Applying stakes a WORK bond. Unlike Connects that vanish to a platform, half of every bond is redistributed to WORK stakers.",
    },
    {
      icon: Wallet,
      state: "In Progress → Submitted",
      title: "Work under a persistent identity",
      desc: "The client selects a freelancer, work proceeds, and completion is asserted with a signed \"work submitted\" attestation tied to the job or milestone ID.",
    },
    {
      icon: BadgeCheck,
      state: "Approved → Released",
      title: "Mutual attestation releases funds",
      desc: "The client signs the release attestation. WorkChain messages the settlement-chain escrow to pay out — zero platform tax on native settlement, one disclosed fee externally.",
    },
    {
      icon: Clock,
      state: "Timed Out",
      title: "Non-response is bounded",
      desc: "A response window is enforced by the escrow contract itself, not the UI: 3–7 days per milestone, up to 14 for full-completion, then auto-release or auto-appeal.",
    },
    {
      icon: Shield,
      state: "Appeal → Resolved",
      title: "Neutral adjudication",
      desc: "Rejection or cancellation after selection freezes escrow and opens an appeal. A staked reviewer pool examines the evidence trail and the outcome is recorded on-chain for both parties.",
    },
  ];
  return (
    <section className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
        <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">How it works</h2>
        <p className="mt-3 max-w-2xl text-muted-foreground leading-relaxed">
          The escrow lifecycle exactly as specified: coordination, identity and dispute resolution live on WorkChain, while funds stay on the settlement chain you already use.
        </p>
        <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {steps.map((s, i) => (
            <div
              key={s.title}
              className="rounded-2xl border border-border bg-background p-6 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <s.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-muted-foreground">STEP {i + 1}</span>
              </div>
              <div className="mt-6 inline-flex rounded-full border border-border px-2.5 py-1 font-mono text-[11px] font-semibold text-muted-foreground">
                {s.state}
              </div>
              <h3 className="mt-3 font-bold text-xl">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Reputation earned across this lifecycle is wallet-linked and portable — identity is a persistent record, not a wallet address, so wallets can rotate without losing standing.
        </p>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center">
        <h2 className="font-display font-black text-3xl sm:text-4xl md:text-6xl tracking-tight">Ready to own your work?</h2>
        <p className="mt-4 text-lg text-muted-foreground">
          Join the sovereign network for human contribution. Your reputation, your wallet, your chain.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/work-token" className="rounded-md bg-foreground text-background px-6 py-3 font-bold hover:opacity-90 transition">
            Get WORK
          </Link>
          <Link to="/network" className="rounded-md border border-border px-6 py-3 font-bold hover:bg-muted transition">
            Read the architecture
          </Link>
        </div>
      </div>
    </section>
  );
}
