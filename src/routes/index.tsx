import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Wallet, Coins, Shield, Sparkles } from "lucide-react";
import { SiteShell } from "@/components/site-layout";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WORK CHAIN — Hire and get hired on-chain" },
      { name: "description", content: "The Web3 freelance marketplace. Post jobs, submit proposals, pay in crypto. Your wallet is your identity." },
      { property: "og:title", content: "WORK CHAIN — Hire and get hired on-chain" },
      { property: "og:description", content: "The Web3 freelance marketplace. Post jobs, submit proposals, pay in crypto." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <SiteShell>
      <Hero />
      <Categories />
      <HowItWorks />
      <CTA />
    </SiteShell>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/15),transparent_60%)]" />
      <div className="mx-auto max-w-7xl px-6 py-20 md:py-28 grid md:grid-cols-2 gap-12 items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            The Web3 freelance marketplace
          </div>
          <h1 className="mt-6 font-display font-black text-5xl md:text-7xl leading-[1.02] tracking-tight">
            Hire. Get paid.<br />
            <span className="text-primary">On-chain.</span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-xl leading-relaxed">
            WORK CHAIN is Upwork rebuilt for Web3. Your wallet is your identity, budgets are in stablecoins, and reputation lives on-chain. No middlemen, no chargebacks, no borders.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/jobs"
              className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition"
            >
              Browse jobs <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/post-job"
              className="inline-flex items-center gap-2 rounded-md border border-border px-6 py-3 text-base font-bold hover:bg-muted transition"
            >
              Post a job
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted-foreground">
            <div>⚡ Pay in USDC</div>
            <div>🔒 Wallet-based auth</div>
            <div>🌍 Global talent, no KYC</div>
          </div>
        </div>

        <div className="relative">
          <div className="rounded-2xl border border-border bg-card shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-muted-foreground">FEATURED JOB</div>
              <div className="text-xs rounded-full bg-primary/10 text-primary px-2 py-0.5 font-bold">OPEN</div>
            </div>
            <h3 className="text-xl font-bold">Solidity dev for ERC-4626 vault audit</h3>
            <p className="text-sm text-muted-foreground">Looking for an experienced Solidity engineer to audit our yield vault before mainnet. 2-week engagement.</p>
            <div className="flex flex-wrap gap-2">
              {["Solidity", "Foundry", "DeFi", "Audit"].map((t) => (
                <span key={t} className="text-xs rounded-full bg-muted px-2 py-1 font-medium">{t}</span>
              ))}
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div>
                <div className="text-2xl font-black">$8,000</div>
                <div className="text-xs text-muted-foreground">USDC budget</div>
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div>Posted by</div>
                <div className="font-mono font-semibold text-foreground">0x7f…3a2c</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Categories() {
  const cats = [
    { title: "Smart contracts", desc: "Solidity, Vyper, Cairo", count: "142 jobs" },
    { title: "Frontend & dApps", desc: "React, wagmi, viem", count: "89 jobs" },
    { title: "Design", desc: "Brand, product, NFT art", count: "56 jobs" },
    { title: "Security & audits", desc: "Reviews, fuzzing, formal", count: "34 jobs" },
    { title: "Content & marketing", desc: "Writing, growth, community", count: "71 jobs" },
    { title: "Protocol research", desc: "Tokenomics, cryptography", count: "22 jobs" },
  ];
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-7xl px-6 py-20">
        <h2 className="font-display font-black text-3xl md:text-5xl tracking-tight">Categories</h2>
        <p className="mt-3 text-muted-foreground">The talent your protocol actually needs.</p>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
              <div className="mt-6 text-xs font-semibold text-primary">{c.count}</div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Wallet, title: "Connect wallet", desc: "Your wallet is your account. No email, no password, no KYC." },
    { icon: Coins, title: "Post or bid", desc: "Clients post jobs with a USDC budget. Freelancers submit proposals." },
    { icon: Shield, title: "Get paid on-chain", desc: "Direct payment in stablecoins. Escrow support coming soon." },
  ];
  return (
    <section className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-6 py-20">
        <h2 className="font-display font-black text-3xl md:text-5xl tracking-tight">How it works</h2>
        <div className="mt-12 grid md:grid-cols-3 gap-6">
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
      <div className="mx-auto max-w-4xl px-6 py-24 text-center">
        <h2 className="font-display font-black text-4xl md:text-6xl tracking-tight">Ready to work on-chain?</h2>
        <p className="mt-4 text-lg text-muted-foreground">Connect your wallet and start hiring or bidding in under 30 seconds.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/jobs" className="rounded-md bg-foreground text-background px-6 py-3 font-bold hover:opacity-90 transition">Browse jobs</Link>
          <Link to="/post-job" className="rounded-md border border-border px-6 py-3 font-bold hover:bg-muted transition">Post a job</Link>
        </div>
      </div>
    </section>
  );
}
