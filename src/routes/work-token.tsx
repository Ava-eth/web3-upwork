import { HostLink } from "@/components/host-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { ArrowRight, Coins, Shield, Zap, TrendingUp, CheckCircle, Flame } from "lucide-react";
import { WorkLogoImage, WorkLogoIcon } from "@/components/icons/workchain-icons";
import {
  ALLOCATIONS,
  BOND_BURN_SHARE,
  BOND_STAKER_SHARE,
  BOND_USD_MAX,
  BOND_USD_MIN,
  PLANNING_FDV,
  PLANNING_PRICE,
  STAKING_TIERS,
  TOTAL_SUPPLY,
  allocationTokens,
  formatTokens,
} from "@/lib/chain-parameters";

export const Route = createFileRoute("/work-token")({
  head: () => ({
    meta: [
      { title: "WORK Token — Supply, Bonds & Staking Tiers | WorkChain" },
      { name: "description", content: "WORK is the native gas token of WorkChain. 100 billion fixed supply, USD-bounded application bonds split 30% treasury / 70% to stakers, and staking tiers that unlock verification and premium mode." },
      { name: "keywords", content: "WORK token, tokenomics, crypto staking, application bonds, WorkChain gas token, deflationary token, real yield" },
      { property: "og:title", content: "WORK Token — Supply, Bonds & Staking Tiers | WorkChain" },
      { property: "og:description", content: "100 billion fixed supply, USD-bounded application bonds split 30% treasury / 70% to stakers, and staking tiers unlocking verification and premium mode." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://workchain.website/work-token" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:title", content: "WORK Token — Supply, Bonds & Staking Tiers | WorkChain" },
      { name: "twitter:description", content: "100 billion fixed supply, USD-bounded application bonds split 30% treasury / 70% to stakers, and staking tiers unlocking verification and premium mode." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/work-token" }],
  }),
  component: WorkTokenPage,
});

const usd = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 0 })}M` : `$${n.toLocaleString()}`;

function WorkTokenPage() {
  return (
    <ResponsiveLayout>
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/15),transparent_60%)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20 md:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold shadow-xs">
              <WorkLogoImage size={18} />
              <span>Native Gas &amp; Utility Token</span>
            </div>
            <h1 className="mt-6 font-display font-black text-3xl sm:text-5xl md:text-7xl leading-[1.02] tracking-tight">
              WORK powers the<br />
              <span className="text-primary">labor economy.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Every transaction on WorkChain is metered and paid in WORK — user-signed or backend-relayed, with no
              ETH abstraction and no paymaster layer masking it. Stake WORK to unlock verification, bond refunds,
              and premium mode.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <HostLink
                to="/get-work"
                className="inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition shadow-sm"
              >
                Acquire WORK <ArrowRight className="h-4 w-4" />
              </HostLink>
              <Link
                to="/docs"
                className="inline-flex items-center gap-2 rounded-xl border border-border px-6 py-3 text-base font-bold hover:bg-muted transition"
              >
                Read the protocol docs
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Supply and valuation */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Supply &amp; valuation</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            A fixed, final supply. The planning price below is used for every illustrative figure on this page and is
            not a commitment to a launch price.
          </p>
          <div className="mt-8 sm:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Stat label="Total supply" value={`${formatTokens(TOTAL_SUPPLY)} WORK`} note="Final, non-inflationary" />
            <Stat label="Planning price" value={`$${PLANNING_PRICE}`} note="Illustrative, not a launch price" />
            <Stat label="Implied FDV" value={`~${usd(PLANNING_FDV)}`} note="At the planning price" />
            <Stat label="Decimals" value="18" note="Standard ERC-20 precision" />
          </div>
        </div>
      </section>

      {/* Utility */}
      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">What WORK is for</h2>
          <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <FeatureCard
              icon={<Zap className="h-5 w-5" />}
              title="Gas on WorkChain"
              desc="Every attestation, submission, approval, and reputation write is metered and paid in WORK. No ETH-abstraction layer."
            />
            <FeatureCard
              icon={<Shield className="h-5 w-5" />}
              title="Staking & governance"
              desc="Stake WORK to unlock platform tiers, qualify for the appeal reviewer pool, and participate in protocol governance."
            />
            <FeatureCard
              icon={<TrendingUp className="h-5 w-5" />}
              title="Application bonds"
              desc={`Clients set the bond to apply, bounded $${BOND_USD_MIN.toFixed(2)}–$${BOND_USD_MAX.toFixed(2)} in USD terms. The cost of applying returns value to the token.`}
            />
          </div>
        </div>
      </section>

      {/* Bond sink */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">The bond sink</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            Clients set the minimum bond required to apply to their job, denominated in WORK and bounded by a
            protocol-wide USD range converted live at application time. The bond is non-refundable regardless of
            outcome — every application, not just successful ones, feeds the sink.
          </p>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Bond range</div>
              <div className="mt-2 font-display font-black text-3xl">
                ${BOND_USD_MIN.toFixed(2)}–${BOND_USD_MAX.toFixed(2)}
              </div>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                USD-equivalent, oracle-converted to WORK at the moment of application. Clients cannot set a bond
                outside this range whatever WORK's price does.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Flame className="h-3.5 w-3.5" /> Burned
              </div>
              <div className="mt-2 font-display font-black text-3xl">{Math.round(BOND_BURN_SHARE * 100)}%</div>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                Permanently removed from supply, creating deflationary pressure tied directly to marketplace volume.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">To stakers</div>
              <div className="mt-2 font-display font-black text-3xl">{Math.round(BOND_STAKER_SHARE * 100)}%</div>
              <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                Redistributed to WORK stakers as real yield — platform usage flows straight through to holders.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Staking tiers */}
      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Staking tiers</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            Fixed WORK thresholds unlock progressively stronger benefits. Dollar figures are illustrative at the $
            {PLANNING_PRICE} planning price.
          </p>
          <div className="mt-8 sm:mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {STAKING_TIERS.map((tier, i) => (
              <TierCard
                key={tier.stake}
                stake={tier.stake}
                title={tier.title}
                benefits={[...tier.benefits]}
                highlighted={i === STAKING_TIERS.length - 1}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Allocation */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Allocation &amp; vesting</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            The community allocation is split into named sub-lines so staking rewards and Chain Hub incentives each
            hold a dedicated budget rather than competing informally for one pool. Vesting discipline matters more to
            long-term token health than the starting price.
          </p>

          <div className="mt-8 sm:mt-10 overflow-hidden rounded-2xl border border-border bg-card">
            <div className="hidden sm:grid grid-cols-12 gap-4 border-b border-border px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              <div className="col-span-4">Allocation</div>
              <div className="col-span-2">Share</div>
              <div className="col-span-2">Tokens</div>
              <div className="col-span-4">Vesting</div>
            </div>
            <ul className="divide-y divide-border">
              {ALLOCATIONS.map((a) => (
                <li key={a.line} className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-5 py-4 items-center">
                  <div className="sm:col-span-4 font-semibold text-sm">{a.line}</div>
                  <div className="sm:col-span-2 flex items-center gap-2">
                    <span className="font-display font-black text-lg">{a.percent}%</span>
                    <span className="text-[11px] text-muted-foreground">{a.range}</span>
                  </div>
                  <div className="sm:col-span-2 font-mono text-sm">{formatTokens(allocationTokens(a.percent))}</div>
                  <div className="sm:col-span-4 text-sm text-muted-foreground">{a.vesting}</div>
                </li>
              ))}
            </ul>
            <div className="border-t border-border px-5 py-3 flex items-center justify-between text-sm">
              <span className="font-bold">Total</span>
              <span className="font-mono">{formatTokens(TOTAL_SUPPLY)} WORK · 100%</span>
            </div>
          </div>

          <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full border border-border">
            {ALLOCATIONS.map((a, i) => (
              <div
                key={a.line}
                title={`${a.line} — ${a.percent}%`}
                style={{ width: `${a.percent}%`, opacity: 1 - i * 0.1 }}
                className="h-full bg-foreground"
              />
            ))}
          </div>
        </div>
      </section>

      {/* Acquisition */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">How to acquire WORK</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            At genesis WORK has no open market. Acquisition runs through a treasury-controlled cross-chain sale — the
            protocol is the counterparty and sets the price. This is not decentralized liquidity, and we do not
            describe it as such until the phase-two migration to a real DEX is live.
          </p>
          <div className="mt-8 sm:mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8 max-w-2xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Planning price</div>
                <div className="text-3xl font-black">${PLANNING_PRICE}</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Settles on</div>
                <div className="font-semibold">5 chains</div>
              </div>
            </div>
            <div className="mt-6 space-y-3 text-sm text-muted-foreground">
              <Bullet>Pay in USDC, ETH, SOL, or AVAX on Ethereum, Base, BNB Chain, Avalanche, or Solana</Bullet>
              <Bullet>Treasury-controlled sale at a fixed or slowly-adjusted price — not an AMM</Bullet>
              <Bullet>Phase two migrates to permissionless floating-price liquidity</Bullet>
            </div>
            <div className="mt-6">
              <HostLink
                to="/get-work"
                className="inline-flex items-center justify-center w-full rounded-xl bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition shadow-sm"
              >
                Get WORK
              </HostLink>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center">
          <h2 className="font-display font-black text-3xl sm:text-4xl md:text-6xl tracking-tight">Own the network you work on</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            WorkChain is an OP Stack rollup settling to Ethereum, with WORK as its native gas token. Every participant
            is aligned to the same asset.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/chain" className="rounded-xl bg-foreground text-background px-6 py-3 font-bold hover:opacity-90 transition shadow-sm">
              Network parameters
            </Link>
            <HostLink to="/jobs" className="rounded-xl border border-border px-6 py-3 font-bold hover:bg-muted transition">
              Browse jobs
            </HostLink>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <CheckCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
      <span>{children}</span>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-display font-black text-2xl truncate">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{note}</div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        {icon}
      </div>
      <h3 className="mt-6 font-bold text-xl">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  );
}

function TierCard({ stake, title, benefits, highlighted }: { stake: number; title: string; benefits: string[]; highlighted?: boolean }) {
  const value = stake * PLANNING_PRICE;
  return (
    <div className={`rounded-2xl border p-6 transition ${highlighted ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
      <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{stake.toLocaleString()} WORK</div>
      <div className="mt-1 text-2xl font-black">~${value.toFixed(0)}</div>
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
