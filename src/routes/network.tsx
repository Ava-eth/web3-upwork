import { HostLink } from "@/components/host-link";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { ArrowRight, Layers, Globe, Scale, Shield, Server, Database } from "lucide-react";

export const Route = createFileRoute("/network")({
  head: () => ({
    meta: [
      { title: "Network Architecture — WorkChain OP Stack L2" },
      { name: "description", content: "WorkChain is built as an OP Stack rollup settling to Ethereum. Learn how settlement, coordination, reputation, and escrow are separated across layers." },
      { property: "og:title", content: "Network Architecture — WorkChain OP Stack L2" },
      { property: "og:description", content: "WorkChain is built as an OP Stack rollup settling to Ethereum. Learn how settlement, coordination, reputation, and escrow are separated across layers." },
      { property: "og:url", content: "https://workchain.website/network" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/network" }],
  }),
  component: NetworkPage,
});

function NetworkPage() {
  return (
    <ResponsiveLayout>
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,theme(colors.primary/15),transparent_60%)]" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20 md:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold">
              <Layers className="h-3.5 w-3.5" />
              Sovereign network architecture
            </div>
            <h1 className="mt-6 font-display font-black text-3xl sm:text-5xl md:text-7xl leading-[1.02] tracking-tight">
              Coordination on WorkChain.<br />
              <span className="text-primary">Settlement anywhere.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              WorkChain itself is where identity, reputation, escrow logic, and dispute resolution live. 
              Settlement and coordination are deliberately separated — workers and clients transact on the chains they already use.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                to="/work-token"
                className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-6 py-3 text-base font-bold hover:opacity-90 transition"
              >
                Get WORK <ArrowRight className="h-4 w-4" />
              </Link>
              <HostLink
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-md border border-border px-6 py-3 text-base font-bold hover:bg-muted transition"
              >
                Marketplace
              </HostLink>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Layer stack</h2>
          <div className="mt-8 sm:mt-12 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <LayerCard
              icon={<Server className="h-5 w-5" />}
              title="WorkChain L2 (OP Stack)"
              desc="Coordination, identity, reputation, escrow logic, and dispute resolution. Native gas token: WORK. Sequencer starts centralized and decentralizes over time."
            />
            <LayerCard
              icon={<Database className="h-5 w-5" />}
              title="Settlement chains"
              desc="Ethereum, Base, BNB Chain, Avalanche, and Solana. Escrow contracts are deployed natively on each chain. Funds never leave the chain they were deposited on."
            />
            <LayerCard
              icon={<Globe className="h-5 w-5" />}
              title="Cross-chain messaging"
              desc="WorkChain instructs settlement-chain escrow contracts via Chainlink CCIP, LayerZero, or Wormhole. Solana integration is a dedicated workstream due to its non-EVM architecture."
            />
            <LayerCard
              icon={<Shield className="h-5 w-5" />}
              title="Ethereum L1 settlement"
              desc="WorkChain settles to Ethereum, inheriting its security and finality. The canonical bridge is rarely used for value transfer — only for WORK gas-token movement."
            />
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Core design decisions</h2>
          <div className="mt-8 sm:mt-10 space-y-6 max-w-3xl">
            <DecisionItem
              title="Chain-neutral settlement"
              desc="Workers and clients never need to hold WORK or interact with WorkChain directly for payment. They use the chains and assets they already hold."
            />
            <DecisionItem
              title="Native WORK gas"
              desc="Every transaction on WorkChain is metered in WORK. The platform maintains a WORK treasury reserve to cover backend-relayed actions."
            />
            <DecisionItem
              title="Portable, wallet-owned reputation"
              desc="Identity is a persistent record with a rotatable controlling wallet, not the wallet address itself. Your track record is yours, even if you switch applications."
            />
            <DecisionItem
              title="Transparent, single-line fees"
              desc="Zero platform tax on WorkChain-native settlement. One disclosed percentage on external-chain settlement. No stacked or hidden layers."
            />
            <DecisionItem
              title="Application bonds that return value"
              desc="Freelancers stake WORK to apply. The bond is non-refundable, but half is redistributed to WORK stakers rather than disappearing to the platform."
            />
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
          <h2 className="font-display font-black text-2xl sm:text-3xl md:text-5xl tracking-tight">Escrow state machine</h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground max-w-2xl">
            A job or milestone moves through defined states. Every transition is recorded on WorkChain, and release instructions are sent to the settlement-chain escrow contract.
          </p>
          <div className="mt-8 sm:mt-10 overflow-x-auto">
            <table className="w-full text-sm border border-border rounded-lg">
              <thead className="bg-muted border-b border-border">
                <tr className="text-left">
                  <th className="p-4 font-semibold">State</th>
                  <th className="p-4 font-semibold">Trigger</th>
                  <th className="p-4 font-semibold">Next</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[
                  { state: "Created", trigger: "Client posts job / milestone", next: "Funded" },
                  { state: "Funded", trigger: "Client deposits into escrow", next: "Open for applications" },
                  { state: "Applied", trigger: "Freelancer stakes bond and applies", next: "Awaiting selection" },
                  { state: "In Progress", trigger: "Client selects freelancer", next: "Submitted / Cancelled" },
                  { state: "Submitted", trigger: "Freelancer signs work-complete attestation", next: "Approved / Rejected / Timed Out" },
                  { state: "Approved", trigger: "Client signs release attestation", next: "Released" },
                  { state: "Appeal Opened", trigger: "Rejection or timeout → appeal", next: "Resolved" },
                  { state: "Resolved", trigger: "Reviewer quorum reaches decision", next: "Released or Refunded" },
                ].map((row) => (
                  <tr key={row.state} className="hover:bg-muted/50">
                    <td className="p-4 font-semibold">{row.state}</td>
                    <td className="p-4 text-muted-foreground">{row.trigger}</td>
                    <td className="p-4 text-muted-foreground">{row.next}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 sm:py-24 text-center">
          <h2 className="font-display font-black text-3xl sm:text-4xl md:text-6xl tracking-tight">Built as a network, not a UI</h2>
          <p className="mt-4 text-lg text-muted-foreground">
            The marketplace is the first app. The chain is the core product. Any app can build on WorkChain's reputation and escrow rails.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/work-token" className="rounded-md bg-foreground text-background px-6 py-3 font-bold hover:opacity-90 transition">
              Get WORK
            </Link>
            <HostLink to="/jobs" className="rounded-md border border-border px-6 py-3 font-bold hover:bg-muted transition">
              Explore marketplace
            </HostLink>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}

function LayerCard({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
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

function DecisionItem({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="flex gap-4">
      <div className="mt-1">
        <Scale className="h-5 w-5 text-primary" />
      </div>
      <div>
        <h3 className="font-bold text-lg">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}
