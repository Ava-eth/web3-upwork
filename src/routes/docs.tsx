import { HostLink } from "@/components/host-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAccount } from "wagmi";
import {
  BookOpen, Wallet, Shield, Coins, Gavel, Trophy, Layers, Users, ArrowRight,
  Fingerprint, Navigation, Globe, CheckCircle2, Lock, Cpu
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Protocol Documentation — WORK CHAIN" },
      {
        name: "description",
        content:
          "Official technical documentation for WORK CHAIN: WorkChain L2 OP Stack rollup, WorkEscrowFactory smart contracts, WNS .work sovereign identity, 3-step Humanity Check, and Geolocation Errands.",
      },
      { property: "og:title", content: "Protocol Documentation — WORK CHAIN" },
      {
        property: "og:description",
        content:
          "WorkChain L2 rollup architecture, smart contract escrow, sovereign WNS names, staking perks, and tamper-evident video proof.",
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
    id: "architecture",
    icon: Layers,
    title: "WorkChain L2 Architecture",
    body: [
      "WorkChain is a dedicated Ethereum Layer-2 rollup (Chain ID: 1114) engineered specifically for trustless global hiring, on-chain escrow settlements, and decentralized task execution.",
      "The network operates with WORK as its native gas and settlement asset. Transactions achieve sub-second block times with deterministic finality, settling cryptographic state roots to Ethereum Layer-1.",
      "Every contract event, escrow lock, milestone transition, and reputation attestation is recorded directly on-chain with immutable auditability.",
    ],
  },
  {
    id: "escrow",
    icon: Shield,
    title: "Smart Contract Escrow (WorkEscrowFactory)",
    body: [
      "All jobs and freelance contracts are governed by the canonical WorkEscrowFactory smart contract deployed on WorkChain L2.",
      "The escrow lifecycle enforces a deterministic state machine: Created → Funded → In Progress → Submitted → Approved → Released.",
      "Funds are locked on-chain by the hiring client at contract start. Upon milestone completion and client approval, the escrow releases funds directly to the freelancer's wallet without intermediary custody.",
      "In the event of an unresolved dispute, either party can trigger arbitration, locking funds until resolved by decentralized review.",
    ],
  },
  {
    id: "humanity",
    icon: Fingerprint,
    title: "Sovereign Identity & 3-Step Humanity Check",
    body: [
      "WORK CHAIN replaces fragmented Web2 identities with sovereign on-chain identity through the Work Name Service (WNS .work domains).",
      "To combat sybil attacks and bot spam, freelancers achieve Verified status through the 3-Step Humanity Check:",
      "1. Own a .work Domain: Register and bind a sovereign WNS domain name to your wallet.",
      "2. Stake WORK Tokens: Hold or stake WORK tokens on WorkChain L2 to unlock KYC threshold access and prove economic commitment.",
      "3. Complete Cryptographic Attestation: Issue a wallet-bound, privacy-preserving cryptographic identity attestation (EIP-191).",
    ],
  },
  {
    id: "staking",
    icon: Coins,
    title: "Abstract Staking & Network Perks",
    body: [
      "The Abstract Staking Engine dynamically reads your live WorkChain L2 WORK holdings and staked balances to automatically unlock platform tiers without manual locking lockups.",
      "• 50+ WORK Held: Unlocks job application proposals and freelancer bidding rights.",
      "• 100+ WORK Held: Unlocks the KYC verification gateway and Humanity Check attestation.",
      "• 500+ WORK Held (Pro Tier): 0% job posting fees, zero proposal bond deduction, priority marketplace discovery, and anonymous burner chat.",
      "Application bonds are burned and shared with token stakers, creating a continuous deflationary loop that penalizes spam while rewarding active participants.",
    ],
  },
  {
    id: "errands",
    icon: Navigation,
    title: "Errands & Geolocation Marketplace",
    body: [
      "Errands enable real-world, time-sensitive physical tasks backed by on-chain smart contract escrow.",
      "• Proximity Verification: Runners accept errands based on browser GPS telemetry, requiring verified location check-in (<= 500m) at the destination.",
      "• Anti-Fraud & VPN Shield: Built-in fraud detection checks for active datacenter proxies, timezone mismatches, and synthetic GPS spoofing.",
      "• Tamper-Evident Video Log: During errand execution, the runner records a continuous local video log. An on-device Web Crypto SHA-256 hash is generated and anchored on-chain.",
      "• Dual-Confirmation & 24h Auto-Release: Both parties confirm delivery for instant settlement. If the requester does not respond within 24 hours of video hash submission, funds auto-release to the runner.",
      "• Anonymous Burner Chat: Premium staked users access zero-persistence ephemeral burner chat rooms for coordinating delivery details.",
    ],
  },
  {
    id: "chainhub",
    icon: Trophy,
    title: "ChainHub Quests & On-Chain Badges",
    body: [
      "ChainHub provides decentralized developer and ecosystem contribution quests.",
      "Participants complete verified technical milestones (deployments, contract interactions, open-source commits) to earn native WORK rewards and soulbound NFT badges minted via the NFTBadgeFactory.",
      "Earned XP feeds directly into your on-chain reputation score, increasing contract matching priority across the WORK CHAIN marketplace.",
    ],
  },
  {
    id: "wallets",
    icon: Wallet,
    title: "Dual-Wallet Infrastructure",
    body: [
      "WORK CHAIN supports both external Web3 wallets (MetaMask, Rainbow, Coinbase Wallet, Rabby, WalletConnect) and secure in-app custodial accounts.",
      "You can link existing hardware and mobile wallets or use the in-app fast execution wallet for seamless micro-gas execution and automated bond handling.",
    ],
  },
];

function DocsPage() {
  const { address } = useAccount();

  return (
    <ResponsiveLayout>
      {/* Header Banner */}
      <div className="border-b border-border bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary">
            <BookOpen className="h-3.5 w-3.5" /> Protocol Architecture
          </div>
          <h1 className="mt-4 font-display font-black text-3xl sm:text-5xl tracking-tight text-foreground">
            How WORK CHAIN Operates
          </h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-muted-foreground leading-relaxed">
            The decentralized infrastructure for Web3 hiring, native L2 smart contract escrow, sovereign WNS identity, and tamper-evident proof systems.
          </p>
        </div>
      </div>

      {/* Docs Body Grid */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="grid lg:grid-cols-[240px_1fr] gap-10">
          
          {/* Sticky Navigation Sidebar */}
          <aside className="lg:sticky lg:top-24 h-max">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2 px-3">
              Navigation
            </div>
            <nav className="rounded-2xl border border-border bg-card p-2 space-y-1 shadow-sm">
              {SECTIONS.map((s) => (
                <a
                  key={s.id}
                  href={`#${s.id}`}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground transition"
                >
                  <s.icon className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">{s.title}</span>
                </a>
              ))}
            </nav>
          </aside>

          {/* Main Sections */}
          <div className="min-w-0 space-y-8">
            {SECTIONS.map((s) => (
              <section
                key={s.id}
                id={s.id}
                className="scroll-mt-24 rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-sm hover:border-primary/40 transition"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <h2 className="font-display font-black text-xl sm:text-2xl tracking-tight text-foreground">{s.title}</h2>
                </div>
                <div className="mt-5 space-y-3">
                  {s.body.map((p, idx) => (
                    <p key={idx} className="text-sm leading-relaxed text-muted-foreground font-normal">
                      {p}
                    </p>
                  ))}
                </div>
              </section>
            ))}

            {/* Quick Action Footer */}
            <div className="rounded-2xl border border-border bg-foreground text-background p-6 sm:p-8 shadow-lg">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-80 mb-1">
                <Cpu className="h-4 w-4" /> Ready to Build
              </div>
              <h2 className="font-display font-black text-2xl tracking-tight">Enter the WorkChain Ecosystem</h2>
              <p className="mt-2 text-sm opacity-85 max-w-xl leading-relaxed">
                Connect your wallet, verify your sovereign .work identity, and begin hiring or taking on on-chain escrow work.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <HostLink
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-background text-foreground px-5 py-2.5 text-xs font-black uppercase tracking-wider hover:-translate-y-px hover:shadow-md transition"
                >
                  {address ? "Open Dashboard" : "Launch App"} <ArrowRight className="h-4 w-4" />
                </HostLink>
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl border border-background/30 px-5 py-2.5 text-xs font-black uppercase tracking-wider text-background hover:bg-background/10 transition"
                >
                  Explore Jobs →
                </Link>
              </div>
            </div>

          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
