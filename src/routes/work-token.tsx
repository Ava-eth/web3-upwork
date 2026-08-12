import { createFileRoute, Link } from "@tanstack/react-router";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { ArrowRight, Coins, Shield, Zap, TrendingUp, CheckCircle } from "lucide-react";

export const Route = createFileRoute("/work-token")({
  head: () => ({
    meta: [
      { title: "WORK Token — Acquire, Stake & Unlock WorkChain" },
      { name: "description", content: "WORK is the native gas token of WorkChain. Acquire WORK through the treasury sale, stake for reputation tiers, and unlock premium platform features." },
      { property: "og:title", content: "WORK Token — Acquire, Stake & Unlock WorkChain" },
      { property: "og:description", content: "WORK is the native gas token of WorkChain. Acquire WORK through the treasury sale, stake for reputation tiers, and unlock premium platform features." },
    ],
    links: [{ rel: "canonical", href: "/work-token" }],
  }),
  component: WorkTokenPage,
});

const PLANNING_PRICE = 0.002;
const TREASURY_ADDRESS = "0xTreasury..."; // configured via env

function WorkTokenPage() {
  return (
    <ResponsiveLayout>
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/15),transparent_60%)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20 md:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold">
              <Coins className="h-3.5 w-3.5" />
              Native gas token
            </div>
            <h1 className="mt-6 font-display font-black text-3xl sm:text-5xl md:text-7xl leading-[1.02] tracking-tight">
              WORK powers the<br />
              <span className="text-primary">labor economy.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Every transaction on WorkChain is metered and paid in WORK. Stake WORK to strengthen your reputation, 
              unlock premium features, and participate in the network that owns your work history.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                to="/dashboard/premium"
                className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition"
              >
                Acquire WORK <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/network"
                className="inline-flex items-center gap-2 rounded-md border border-border px-6 py-3 text-base font-bold hover:bg-muted transition"
              >
                Why a chain?
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">What WORK is for</h2>
          <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <FeatureCard
              icon={<Zap className="h-5 w-5" />}
              title="Gas on WorkChain"
              desc="Every attestation, submission, approval, and reputation write is paid in WORK. No ETH-abstraction layer."
            />
            <FeatureCard
              icon={<Shield className="h-5 w-5" />}
              title="Reputation staking"
              desc="Stake WORK to signal commitment, deter Sybils, and unlock verified badges and premium platform tiers."
            />
            <FeatureCard
              icon={<TrendingUp className="h-5 w-5" />}
              title="Application bonds"
              desc="Freelancers stake WORK to apply. Half is redistributed to stakers — the cost of applying returns value to the ecosystem."
            />
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Staking tiers</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            Stake WORK to unlock progressively stronger platform benefits. Figures are illustrative at the ${PLANNING_PRICE} planning price.
          </p>
          <div className="mt-8 sm:mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <TierCard
              stake={1000}
              price={PLANNING_PRICE}
              title="Verified badge"
              benefits={["KYC fast-track", "Blue check on profile", "Higher trust signal"]}
            />
            <TierCard
              stake={2000}
              price={PLANNING_PRICE}
              title="WORK Refund"
              benefits={["Application bond refund", "Reduced pay-to-play cost", "Staker redistribution credit"]}
            />
            <TierCard
              stake={3000}
              price={PLANNING_PRICE}
              title="Premium mode"
              benefits={["Premium org + freelancer features", "Priority placement", "Reduced settlement fees"]}
              highlighted
            />
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Treasury sale</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            At genesis, WORK is acquired through a treasury-controlled sale. Pay in USDC, ETH, SOL, or AVAX on your chain of choice; 
            the contract releases WORK to your WorkChain address at a fixed or slowly-adjusted price.
          </p>
          <div className="mt-8 sm:mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8 max-w-2xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Current price</div>
                <div className="text-3xl font-black">${PLANNING_PRICE.toFixed(3)}</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Network</div>
                <div className="font-semibold">WorkChain L2</div>
              </div>
            </div>
            <div className="mt-6 space-y-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-primary" /> No AMM at genesis — protocol is the counterparty</div>
              <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-primary" /> Fixed or slowly-adjusted price</div>
              <div className="flex items-center gap-2"><CheckCircle className="h-4 w-4 text-primary" /> Pay on Ethereum, Base, BNB, Avalanche, or Solana</div>
            </div>
            <div className="mt-6 p-3 rounded-md bg-muted text-xs font-mono break-all">
              Treasury: {TREASURY_ADDRESS}
            </div>
            <div className="mt-6">
              <Link
                to="/dashboard/premium"
                className="inline-flex items-center justify-center w-full rounded-md bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition"
              >
                Buy WORK
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center">
          <h2 className="font-display font-black text-3xl sm:text-4xl md:text-6xl tracking-tight">Own the network you work on</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            WorkChain is not a marketplace bolted onto someone else's chain. It is a sovereign network, and WORK aligns every participant.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/network" className="rounded-md bg-foreground text-background px-6 py-3 font-bold hover:opacity-90 transition">
              Read the architecture
            </Link>
            <Link to="/jobs" className="rounded-md border border-border px-6 py-3 font-bold hover:bg-muted transition">
              Browse jobs
            </Link>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-xl border border-border bg-background p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
        {icon}
      </div>
      <h3 className="mt-6 font-bold text-xl">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}

function TierCard({ stake, price, title, benefits, highlighted }: { stake: number; price: number; title: string; benefits: string[]; highlighted?: boolean }) {
  const usd = stake * price;
  return (
    <div className={`rounded-xl border p-6 ${highlighted ? 'border-primary bg-primary/5' : 'border-border bg-background'}`}>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{stake.toLocaleString()} WORK</div>
      <div className="mt-1 text-2xl font-black">~${usd.toFixed(0)}</div>
      <h3 className="mt-4 font-bold text-lg">{title}</h3>
      <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
        {benefits.map((b) => (
          <li key={b} className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            {b}
          </li>
        ))}
      </ul>
    </div>
  );
}
