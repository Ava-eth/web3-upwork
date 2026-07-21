import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Wallet, Coins, Shield, Sparkles } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WORK CHAIN — The Professional Hiring Infrastructure for Web3" },
      { name: "description", content: "Beyond freelancing: Full-time jobs, DAO roles, grants, bounties, and more. On-chain reputation. Verified portfolios. Smart escrow. Built for Web3 teams by Web3 builders." },
      { property: "og:title", content: "WORK CHAIN — The Professional Hiring Infrastructure for Web3" },
      { property: "og:description", content: "Professional hiring infrastructure for Web3. Jobs, DAOs, grants, bounties, and verified talent—all in one place." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <ResponsiveLayout>
      <Hero />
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
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20 md:py-28 grid md:grid-cols-2 gap-8 sm:gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            The Professional Hiring Infrastructure for Web3
          </div>
          <h1 className="mt-6 font-display font-black text-3xl sm:text-5xl md:text-7xl leading-[1.02] tracking-tight">
            Beyond freelancing.<br />
            <span className="text-primary">Built for Web3.</span>
          </h1>
          <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
            More than a job board. WORK CHAIN is where protocols hire developers, DAOs find contributors, 
            and talent builds verifiable on-chain reputation. No middlemen. No borders. Just work that matters.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition"
            >
              Explore opportunities <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/post-job"
              className="inline-flex items-center gap-2 rounded-md border border-border px-6 py-3 text-base font-bold hover:bg-muted transition"
            >
              Post a role
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted-foreground">
            <div>⚡ Crypto payments</div>
            <div>🔒 On-chain reputation</div>
            <div>🌍 Verified portfolios</div>
            <div>🤝 Smart escrow</div>
          </div>
        </div>

        <div className="relative">
          <div className="rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-muted-foreground">FEATURED ROLE</div>
              <div className="text-xs rounded-full bg-primary/10 text-primary px-2 py-0.5 font-bold">OPEN</div>
            </div>
            <h3 className="text-xl font-bold">Senior Solidity Engineer · Full-time</h3>
            <p className="text-sm text-muted-foreground">Leading DeFi protocol looking for an experienced engineer to build next-gen yield infrastructure. Remote, competitive salary in USDC + tokens.</p>
            <div className="flex flex-wrap gap-2">
              {["Solidity", "DeFi", "Remote", "Full-time"].map((t) => (
                <span key={t} className="text-xs rounded-full bg-muted px-2 py-1 font-medium">{t}</span>
              ))}
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div>
                <div className="text-2xl font-black">$120-180k</div>
                <div className="text-xs text-muted-foreground">Annual, USDC + equity</div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div>Posted by</div>
                <div className="font-mono font-semibold text-foreground">Verified Protocol</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Categories() {
  const { data: stats } = useQuery({
    queryKey: ['job-category-stats'],
    queryFn: async () => {
      const { data: jobs } = await supabase
        .from('jobs')
        .select('job_category');
      
      // Count jobs by category
      const counts: Record<string, number> = {};
      jobs?.forEach(job => {
        if (job.job_category) {
          counts[job.job_category] = (counts[job.job_category] || 0) + 1;
        }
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
            <Link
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
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Wallet, title: "Connect & verify", desc: "Link your wallet, GitHub, ENS. Build verifiable on-chain reputation from day one." },
    { icon: Coins, title: "Find work that fits", desc: "Freelance, full-time, DAO roles, grants, bounties. Filter by expertise and compensation type." },
    { icon: Shield, title: "Work with confidence", desc: "Milestone-based escrow. Crypto or stablecoin payments. Verified company trust scores." },
  ];
  return (
    <section className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
        <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">How it works</h2>
        <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-xl border border-border bg-background p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <s.icon className="h-5 w-5" />
              </div>
              <div className="mt-6 text-xs font-bold text-muted-foreground">STEP {i + 1}</div>
              <h3 className="mt-1 font-bold text-xl">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center">
        <h2 className="font-display font-black text-3xl sm:text-4xl md:text-6xl tracking-tight">Ready to build the future?</h2>
        <p className="mt-4 text-lg text-muted-foreground">
          Join the professional hiring infrastructure built for Web3 teams, by Web3 builders.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/jobs" className="rounded-md bg-foreground text-background px-6 py-3 font-bold hover:opacity-90 transition">
            Explore opportunities
          </Link>
          <Link to="/post-job" className="rounded-md border border-border px-6 py-3 font-bold hover:bg-muted transition">
            Post a role
          </Link>
        </div>
      </div>
    </section>
  );
}
