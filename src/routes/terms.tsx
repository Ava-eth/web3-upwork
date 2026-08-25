import { createFileRoute } from "@tanstack/react-router";
import { FileText, Scale } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — WorkChain" },
      { name: "description", content: "WorkChain Terms of Service: rules, smart contract escrows, and marketplace guidelines." },
      { property: "og:title", content: "Terms of Service — WorkChain" },
      { property: "og:url", content: "https://workchain.website/terms" },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        <div className="border-b border-border pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-bold uppercase">
            <Scale className="h-3.5 w-3.5 text-primary" /> Terms & Conditions
          </div>
          <h1 className="mt-4 font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
            Terms of Service
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Last updated: August 2026. Guidelines governing the use of WorkChain protocol and smart contracts.
          </p>
        </div>

        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">1. Protocol Usage</h2>
            <p>
              By accessing WorkChain, connecting a Web3 wallet, or executing smart contract transactions, you agree to comply with these terms. You are responsible for maintaining control of your private keys and wallet security.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">2. Escrow & Smart Contracts</h2>
            <p>
              WorkChain provides smart contract infrastructure for escrow, dispute arbitration, and WNS domain resolution. Transactions confirmed on-chain are final.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">3. Marketplace Conduct</h2>
            <p>
              Users must refrain from submitting fraudulent proposals, malicious software, or deceptive job listings. Application bonds price out spam and preserve marketplace integrity.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">4. Limitation of Liability</h2>
            <p>
              WorkChain is decentralized software. Users interact with smart contracts at their own risk and are responsible for verifying transaction parameters prior to execution.
            </p>
          </section>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
