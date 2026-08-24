import { HostLink } from "@/components/host-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAccount } from "wagmi";
import {
  BookOpen, Wallet, Shield, Coins, Gavel, Trophy, Layers, Users, ArrowRight,
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Docs — How WorkChain works" },
      {
        name: "description",
        content:
          "Protocol documentation for WorkChain: accounts, escrow, WORK bonds, staking tiers, appeals, reputation attestations and the L2 settlement layer.",
      },
      { property: "og:title", content: "Docs — How WorkChain works" },
      {
        property: "og:description",
        content:
          "Accounts, escrow, WORK bonds, staking tiers, appeals, reputation and the WorkChain L2 settlement layer.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://workchain.website/docs" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/docs" }],
  }),
  component: DocsPage,
});

const SECTIONS = [
  {
    id: "accounts",
    icon: Users,
    title: "Accounts & identity",
    body: [
      "Connecting a wallet is sign-in. On first connect you pick an account type: freelancer, client (organisation) or anonymous.",
      "Freelancers apply for work and cannot post jobs. Clients post jobs, run an organisation workspace (projects, team, builders, contacts) and hire.",
      "Anonymous accounts are premium-only. They hire without KYC and can only post jobs after depositing escrow funds up front.",
      "Setting a username replaces your address across the product; your address stays visible as a secondary identifier.",
    ],
  },
  {
    id: "wallet",
    icon: Wallet,
    title: "In-app wallet",
    body: [
      "Every account gets a custodial ERC-20 account managed by the protocol. You may also link a wallet you already own.",
      "Only settlement-layer assets can be deposited. Balances are credited against an on-chain deposit transaction hash.",
      "The in-app wallet is used to buy WORK and to pay application bonds and gas. Gas is a flat 0.25 WORK per custodial action.",
    ],
  },
  {
    id: "work",
    icon: Coins,
    title: "WORK token & application bonds",
    body: [
      "WORK is the network's work-unit token, priced at $0.10 during bootstrap. Buy it on Get WORK by swapping any settlement asset, or claim 1 WORK per day per wallet/IP on Sepolia testnet.",
      "Free accounts pay a 5 WORK bond plus 0.25 WORK gas per application.",
      "1,000+ WORK staked: 2.5 WORK bond plus gas. 2,000+ WORK staked: 2.5 WORK bond, refundable. Pro or 3,000+ WORK staked: no bond, gas only.",
      "Bonds exist to price spam out of the marketplace, not to tax work.",
    ],
  },
  {
    id: "escrow",
    icon: Shield,
    title: "Escrow lifecycle",
    body: [
      "Contracts move through a strict state machine: created → funded → in progress → submitted → approved → released.",
      "A client funds escrow before a freelancer starts. Submitted work can be approved or sent back for revision.",
      "Release settles the contract and unlocks a verified review for both sides. Every transition is written to an immutable escrow event log.",
    ],
  },
  {
    id: "appeals",
    icon: Gavel,
    title: "Appeals & the contract room",
    body: [
      "Each contract has a private room shared by the client and the assigned freelancer only.",
      "Opening an appeal freezes the escrow in a disputed state and adds a protocol reviewer to the same thread — no side channels.",
      "Both parties submit evidence. A reviewer resolves with a split between client refund and freelancer payment.",
    ],
  },
  {
    id: "reputation",
    icon: Trophy,
    title: "Reputation & reviews",
    body: [
      "Reputation is computed from settled contracts, review scores, stake and ChainHub contributions, and maps to a badge tier.",
      "A review is only marked verified when the job it refers to actually settled through funded escrow.",
      "ChainHub campaigns let organisations publish quests; contributors earn XP that feeds the same reputation surface.",
    ],
  },
  {
    id: "chain",
    icon: Layers,
    title: "WorkChain L2",
    body: [
      "WorkChain is an OP Stack rollup settling to Ethereum. Escrow, bonds and attestations are designed to migrate on-chain without changing the product surface.",
      "The Chain section exposes network status, an explorer, a bridge and validators. Until a deployment is configured, those pages show a clearly labelled unconfigured state instead of fake data.",
    ],
  },
];

function DocsPage() {
  const { address } = useAccount();
  
  return (
    <ResponsiveLayout>
      <div className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-bold uppercase tracking-wider">
            <BookOpen className="h-3.5 w-3.5" /> Documentation
          </div>
          <h1 className="mt-4 font-display font-black text-4xl md:text-5xl tracking-tight">
            How WorkChain works
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            The protocol in plain terms — accounts, money, disputes and settlement.
            Everything here matches what the app actually enforces.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="grid lg:grid-cols-[220px_1fr] gap-10">
          <aside className="lg:sticky lg:top-24 h-max">
            <nav className="rounded-2xl border border-border bg-card p-2">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
                >
                  <s.icon className="h-4 w-4" />
                  {s.title}
                </a>
              ))}
            </nav>
          </aside>

          <div className="min-w-0 space-y-8">
            {SECTIONS.map((s) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-24 rounded-2xl border border-border bg-card p-6 sm:p-8"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-muted">
                    <s.icon className="h-4 w-4" />
                  </span>
                  <h2 className="font-display font-black text-2xl tracking-tight">{s.title}</h2>
                </div>
                <div className="mt-4 space-y-3">
                  {s.body.map((p) => (
                    <p key={p} className="text-sm leading-relaxed text-muted-foreground">
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            ))}

            <div className="rounded-2xl border border-border bg-foreground text-background p-6 sm:p-8">
              <h2 className="font-display font-black text-2xl tracking-tight">Ready to start?</h2>
              <p className="mt-2 text-sm opacity-80">
                Open the app, pick an account type and fund your in-app wallet.
              </p>
              <HostLink
                to="/dashboard"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-background text-foreground px-4 py-2 text-sm font-bold hover:-translate-y-px transition"
              >
                {address ? 'Dashboard' : 'Launch app'} <ArrowRight className="h-4 w-4" />
              </HostLink>
            </div>
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
