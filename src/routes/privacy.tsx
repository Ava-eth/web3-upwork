import { createFileRoute, Link } from "@tanstack/react-router";
import { Shield, Lock, Eye, FileText } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — WorkChain" },
      { name: "description", content: "WorkChain Privacy Policy: how your wallet address, identity, and marketplace interactions are handled." },
      { property: "og:title", content: "Privacy Policy — WorkChain" },
      { property: "og:url", content: "https://workchain.website/privacy" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        <div className="border-b border-border pb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-bold uppercase">
            <Shield className="h-3.5 w-3.5 text-primary" /> Legal & Compliance
          </div>
          <h1 className="mt-4 font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Last updated: August 2026. Self-sovereign identity and data practices on WorkChain.
          </p>
        </div>

        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">1. Wallet-First Architecture</h2>
            <p>
              WorkChain is built on self-sovereign Web3 principles. Your public wallet address acts as your account identifier. We do not collect passwords, tracking cookies, or intrusive personal identity records.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">2. Information Collection</h2>
            <p>
              When you interact with WorkChain, the protocol processes:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Public Blockchain Data:</strong> On-chain transaction hashes, contract states, and WNS domain registrations.</li>
              <li><strong>Profile Information:</strong> Optional display names, avatars, and bio descriptions that you choose to publish.</li>
              <li><strong>Communications:</strong> Encrypted in-app messaging and contract dispute submissions.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">3. On-Chain Data Immutability</h2>
            <p>
              Transactions executed on the WorkChain L2 settlement layer are permanent and publicly accessible on the blockchain ledger by design.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-bold text-base text-foreground">4. Contact & Inquiries</h2>
            <p>
              For privacy inquiries or technical questions regarding data retention, contact the protocol team via our official community channels or docs.
            </p>
          </section>
        </div>
      </div>
    </ResponsiveLayout>
  );
}
