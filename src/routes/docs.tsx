import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import {
  Layers, Shield, Fingerprint, Coins, Navigation, Trophy, Lock,
  Search, ExternalLink, Copy, Check, ChevronRight, BookOpen,
  Terminal, ArrowRight, Code2, AlertTriangle, ShieldCheck, Zap, Sparkles
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { toast } from "sonner";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Protocol Documentation — WORK CHAIN" },
      {
        name: "description",
        content:
          "Official technical documentation for WORK CHAIN: OP Stack L2 rollup, non-burning application bonds, staker yield distribution, 3-step sovereign identity, geolocation errands, and client-side E2EE chat.",
      },
      { property: "og:title", content: "Protocol Documentation — WORK CHAIN" },
      {
        property: "og:description",
        content:
          "Complete protocol specification: OP Stack L2, smart contract escrow, sovereign WNS names, non-burning bond redistribution, and decentralized E2EE communication.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://workchain.website/docs" },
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
  const [activeSection, setActiveSection] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyCode = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const SECTIONS: DocSection[] = [
    {
      id: "overview",
      category: "1. Core Protocol",
      title: "WorkChain L2 Rollup Architecture",
      badge: "Chain ID 1114",
      description: "Sovereign OP Stack Layer-2 rollup engineered specifically for decentralized labor, smart escrow settlement, and portable on-chain reputation.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            <strong>WorkChain L2</strong> is an Ethereum Layer-2 optimistic rollup powered by the OP Stack. It operates with the native <strong>WORK token</strong> as its base gas and execution asset, providing deterministic sub-second block times and ultra-low transaction fees while settling cryptographic state roots directly to Ethereum Layer-1 (Sepolia on Testnet).
          </p>

          <div className="grid sm:grid-cols-2 gap-4 my-4">
            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1.5">
              <span className="text-[10px] font-mono uppercase font-bold text-foreground">Rollup Network Specs</span>
              <ul className="text-xs space-y-1 font-mono text-foreground/90">
                <li>• Network Name: <span className="text-primary font-bold">Workchain Testnet</span></li>
                <li>• Chain ID: <span className="text-primary font-bold">1114</span></li>
                <li>• Base Gas Token: <span className="text-primary font-bold">WORK (18 Decimals)</span></li>
                <li>• RPC Endpoint: <span className="text-primary">https://rpc.workchain.website</span></li>
                <li>• Settlement Layer: <span className="text-primary">Ethereum Sepolia (L1)</span></li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-1.5">
              <span className="text-[10px] font-mono uppercase font-bold text-foreground">Sovereign Architecture Advantages</span>
              <ul className="text-xs space-y-1 text-foreground/80">
                <li>• <strong>Zero Platform Tax:</strong> No 20% Web2 freelance commissions.</li>
                <li>• <strong>Custom Gas Token:</strong> All gas and contracts execute in WORK.</li>
                <li>• <strong>EVM Equivalence:</strong> Full Solidity and Viem/Wagmi compatibility.</li>
                <li>• <strong>Instant Finality:</strong> Sub-second state updates for escrow milestones.</li>
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2">
            <div className="text-xs font-bold text-foreground flex items-center gap-2">
              <Terminal className="h-4 w-4 text-primary" /> Add WorkChain L2 to MetaMask / Web3 Wallet
            </div>
            <pre className="p-3 rounded-xl bg-background border border-border font-mono text-xs text-foreground overflow-x-auto">
{`{
  "chainId": "0x45A", // 1114 in hex
  "chainName": "Workchain Testnet",
  "nativeCurrency": { "name": "WORK", "symbol": "WORK", "decimals": 18 },
  "rpcUrls": ["https://rpc.workchain.website"],
  "blockExplorerUrls": ["https://workchain.website/chain/explorer"]
}`}
            </pre>
          </div>
        </div>
      ),
    },
    {
      id: "bonds",
      category: "2. Economic Model",
      title: "Non-Burning Application Bonds & Yield Split",
      badge: "Anti-Spam Engine",
      description: "Anti-spam proposal bonding mechanism with 100% economic recycling: 30% to Protocol Treasury and 70% distributed to WORK stakers.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            On traditional freelance platforms, applying costs nothing, resulting in massive bot spam and low-effort proposals. WorkChain solves this via <strong>Dynamic Application Bonds</strong>.
          </p>

          <div className="p-4 rounded-2xl border border-primary/30 bg-primary/5 space-y-2">
            <h4 className="font-bold text-foreground text-xs uppercase tracking-wider">How the Bond Operates (Step-by-Step)</h4>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-foreground/90">
              <li><strong>Client Sets Bond Range:</strong> Bounded between $0.01 and $5.00 USD (e.g. $0.50).</li>
              <li><strong>Dynamic WORK Conversion:</strong> Converts live to WORK equivalent at current market valuation (e.g. $0.50 = 250 WORK at $0.002/WORK).</li>
              <li><strong>Zero Token Burning:</strong> 100% of the bond is economically preserved.</li>
              <li><strong>30% Protocol Treasury:</strong> Sent to the protocol treasury to fund developer grants, node operations, and ecosystem security.</li>
              <li><strong>70% Stakers Distribution Contract (DC):</strong> Sent directly to the Distribution Contract and made claimable by all active WORK token stakers.</li>
            </ol>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-border bg-card">
              <span className="text-xs font-bold text-foreground">🏛️ 30% Protocol Treasury</span>
              <p className="text-xs text-muted-foreground mt-1">
                Accumulates protocol reserves to ensure perpetual liquidity, node operations, and decentralized development bounties.
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5">
              <span className="text-xs font-bold text-emerald-600">📈 70% Staker Dividend Yield</span>
              <p className="text-xs text-muted-foreground mt-1">
                Distributed programmatically to stakers. Staking more WORK yields a larger proportional share of all global application fees.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "identity",
      category: "3. Sovereign Identity",
      title: "3-Step Verified Identity & Mandatory Profile Gate",
      badge: "Sybil Defense",
      description: "Decentralized verification requiring sovereign .work domain ownership, minimum WORK staking, and ZK Humanity attestation with IPFS resume pinning.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            To eliminate fake accounts and malicious actors without compromising user privacy, WorkChain requires three cryptographic proofs to achieve the <strong>Verified Freelancer / Client</strong> badge:
          </p>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl border border-border bg-card flex items-start gap-3">
              <div className="p-2 rounded-xl bg-foreground text-background font-mono font-bold text-xs">01</div>
              <div>
                <h5 className="font-bold text-foreground text-xs">Sovereign .work Domain (WNS)</h5>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Own a registered Work Name Service domain (e.g. <code>alice.work</code>) resolved via the canonical registry contract.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-card flex items-start gap-3">
              <div className="p-2 rounded-xl bg-foreground text-background font-mono font-bold text-xs">02</div>
              <div>
                <h5 className="font-bold text-foreground text-xs">Hold or Stake ≥100 WORK</h5>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Maintain at least 100 WORK staked or held on WorkChain L2 to prove economic commitment and unlock KYC access.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-card flex items-start gap-3">
              <div className="p-2 rounded-xl bg-foreground text-background font-mono font-bold text-xs">03</div>
              <div>
                <h5 className="font-bold text-foreground text-xs">Cryptographic ZK Humanity Attestation</h5>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Issue an on-chain cryptographic signature proving human uniqueness and sybil resistance without leaking personal identity documents.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-border bg-muted/30 space-y-2">
            <h5 className="font-bold text-foreground text-xs flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Decentralized IPFS Resume Pinning
            </h5>
            <p className="text-xs text-muted-foreground">
              During mandatory profile setup, freelancers pin their PDF resume and portfolio certifications directly to IPFS. Public profiles render a verifiable <strong>"📄 Download Verified Resume"</strong> button linking to the immutable IPFS gateway hash.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "errands",
      category: "4. Real-World Errands",
      title: "Geolocation Errands & Physical Bounties",
      badge: "Premium Mode",
      description: "On-demand real-world tasks, physical deliveries, and rapid errands protected by native WORK smart contract escrow and tamper-evident video logs.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            <strong>Errands</strong> extends the WorkChain labor network from purely digital services to physical, real-world tasks (deliveries, local inspection, on-site hardware support).
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
              <span className="text-xs font-bold text-foreground">📍 Proximity &amp; Anti-Spoofing</span>
              <p className="text-xs text-muted-foreground">
                Runners verify their physical arrival within 500m of the destination. The client-side anti-fraud shield flags datacenter IP proxies and synthetic GPS spoofing.
              </p>
            </div>
            <div className="p-4 rounded-2xl border border-border bg-card space-y-1">
              <span className="text-xs font-bold text-foreground">📹 Tamper-Evident SHA-256 Video Log</span>
              <p className="text-xs text-muted-foreground">
                Runners capture a local completion video. An in-browser Web Crypto SHA-256 hash is computed and stamped onto the escrow record before release.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-1">
            <span className="text-xs font-bold text-amber-600">⚡ Premium Mode Gating</span>
            <p className="text-xs text-muted-foreground">
              Posting and claiming errands unlocks at <strong>Premium Mode</strong> (requiring ≥3,000 WORK staked, active sovereign .work domain, and verified KYC attestation).
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "chainhub",
      category: "5. ChainHub & Growth",
      title: "ChainHub Quests & Affiliate Referral Engine",
      badge: "DC Funded",
      description: "Developer quests, soulbound NFT badge minting, and the sovereign affiliate referral program funded directly from the Distribution Contract pool.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            <strong>ChainHub</strong> is the ecosystem contribution engine where builders, community members, and ambassadors complete on-chain tasks to earn native WORK rewards and soulbound quest badges.
          </p>

          <div className="p-4 rounded-2xl border border-border bg-card space-y-3">
            <h5 className="font-bold text-foreground text-xs flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" /> Affiliate &amp; Growth Referral Engine
            </h5>
            <p className="text-xs text-muted-foreground">
              Every user receives an automated sovereign referral link mapped to their <code>.work</code> domain or wallet address (e.g. <code>https://workchain.website/chainhub?ref=alice.work</code>).
            </p>
            <ul className="text-xs space-y-1 text-foreground/80 font-mono">
              <li>• Referrer Reward: <span className="text-emerald-500 font-bold">+50 WORK</span> per qualified onboarded user.</li>
              <li>• Referee Welcome Bonus: <span className="text-emerald-500 font-bold">+25 WORK</span> credited upon identity completion.</li>
              <li>• Funding Source: Paid directly out of the <strong>Distribution Contract (DC)</strong> rewards pool.</li>
              <li>• 1-Click Social Sharing: Direct pre-filled triggers for Twitter/X and Telegram.</li>
            </ul>
          </div>
        </div>
      ),
    },
    {
      id: "security",
      category: "6. Security & Cryptography",
      title: "Decentralized End-to-End Encrypted (E2EE) Chat",
      badge: "AES-256-GCM",
      description: "Peer-to-peer zero-knowledge encrypted messaging with client-side local IndexedDB media storage and zero server plaintext access.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            To guarantee complete confidentiality and avoid central database surveillance, all private communications in <strong>Contract Rooms</strong> and <strong>Anonymous Burner Chats</strong> use sovereign client-side encryption.
          </p>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl border border-border bg-card space-y-1">
              <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-500" /> AES-256-GCM
              </span>
              <p className="text-[11px] text-muted-foreground">
                Messages encrypted in-browser with 100,000 PBKDF2 rounds and fresh 12-byte random IVs per message.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-card space-y-1">
              <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-primary" /> Zero Server Plaintext
              </span>
              <p className="text-[11px] text-muted-foreground">
                Database only receives opaque ciphertext strings (<code>wc_e2ee:iv:cipher</code>). No plaintext ever touches servers.
              </p>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-card space-y-1">
              <span className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                <Coins className="h-3.5 w-3.5 text-amber-500" /> Local Media Storage
              </span>
              <p className="text-[11px] text-muted-foreground">
                Shared images are stored in user browser storage (IndexedDB), eliminating hosting memory overhead.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl border border-destructive/30 bg-destructive/5 space-y-1.5">
            <span className="text-xs font-bold text-destructive flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Conditional Appeal Arbitration Only
            </span>
            <p className="text-xs text-muted-foreground">
              Conversations remain strictly peer-to-peer between client and freelancer. Admins and reviewers have zero access unless an on-chain dispute/appeal is explicitly opened by a contract participant.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "contracts",
      category: "7. Smart Contracts & Addresses",
      title: "Canonical Smart Contract Directory",
      badge: "WorkChain L2",
      description: "Verified contract addresses, factory interfaces, and RPC endpoints deployed on the WorkChain network.",
      content: (
        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <p>
            All platform coordination executes through verified smart contracts deployed on WorkChain L2 (Chain ID <code>1114</code>):
          </p>

          <div className="divide-y divide-border border border-border rounded-2xl bg-card overflow-hidden text-xs">
            {[
              { label: "WNS Registry (.work domains)", address: "0x7fb890779965f0131c31691060010a92492ec918" },
              { label: "Distribution Contract (DC)", address: "0x5FbDB2315678afecb367f032d93F642f64180aa3" },
              { label: "Work Escrow Factory", address: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512" },
              { label: "Quest NFT Badge Factory", address: "0xA30Da6DE97f68A80c433aBc03669106A70Bd4B3F" },
              { label: "Native WORK Faucet", address: "0x31f0098b91c0bce03c2e34f85470192982118807" },
              { label: "Sepolia OptimismPortal (L1)", address: "0x5a301bfd8cb368dd303a2f2f939e891b0dbda949" },
            ].map((c) => (
              <div key={c.address} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="font-bold text-foreground">{c.label}</span>
                <div className="flex items-center gap-2 font-mono text-[11px] bg-muted/60 px-2.5 py-1 rounded-lg">
                  <span className="truncate max-w-[280px] sm:max-w-none">{c.address}</span>
                  <button
                    onClick={() => copyCode(c.address, c.address)}
                    className="hover:text-primary transition cursor-pointer"
                    title="Copy address"
                  >
                    {copiedKey === c.address ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  </button>
                </div>
              </div>
            ))}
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

  return (
    <ResponsiveLayout>
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* Top GitBook Breadcrumbs & Search Header */}
        <div className="border-b border-border bg-card/40 backdrop-blur-md sticky top-16 z-30 px-4 sm:px-8 py-3.5">
          <div className="mx-auto max-w-7xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <BookOpen className="h-4 w-4 text-primary" />
              <span>Docs</span>
              <ChevronRight className="h-3 w-3" />
              <span className="font-semibold text-foreground">
                {SECTIONS.find((s) => s.id === activeSection)?.title ?? "Overview"}
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search protocol docs..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-border bg-background outline-none focus:border-primary font-medium"
              />
            </div>
          </div>
        </div>

        {/* 2-Column GitBook Layout */}
        <div className="mx-auto max-w-7xl w-full px-4 sm:px-8 py-8 grid lg:grid-cols-[280px_minmax(0,1fr)] gap-8 items-start">
          {/* Left GitBook Sidebar */}
          <aside className="sticky top-32 space-y-6 hidden lg:block">
            <div className="space-y-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground px-3">
                Protocol Navigation
              </span>

              <div className="space-y-1 pt-2">
                {filteredSections.map((s) => {
                  const isActive = activeSection === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setActiveSection(s.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-between gap-2 cursor-pointer ${
                        isActive
                          ? "bg-foreground text-background font-bold shadow-sm"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <span className="truncate">{s.title}</span>
                      {s.badge && (
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold ${
                          isActive ? "bg-background/20 text-background" : "bg-muted text-muted-foreground"
                        }`}>
                          {s.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-card/60 space-y-2">
              <span className="text-xs font-bold text-foreground">Need Technical Help?</span>
              <p className="text-[11px] text-muted-foreground">
                Join our developer Discord, review contract audits, or inspect our GitHub repository.
              </p>
              <a
                href="https://github.com/Ava-eth/web3-upwork"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline pt-1"
              >
                <span>GitHub Repository</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </aside>

          {/* Right Main Content Area */}
          <main className="space-y-12 min-w-0">
            {filteredSections.map((section) => (
              <article
                key={section.id}
                id={section.id}
                className="scroll-mt-36 p-6 sm:p-8 rounded-3xl border border-border bg-card shadow-sm space-y-6"
              >
                <div className="border-b border-border pb-5 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      {section.category}
                    </span>
                    {section.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold font-mono">
                        {section.badge}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-foreground">
                    {section.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {section.description}
                  </p>
                </div>

                <div>
                  {section.content}
                </div>
              </article>
            ))}
          </main>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
