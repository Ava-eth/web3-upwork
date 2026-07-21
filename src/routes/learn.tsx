import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-layout";

export const Route = createFileRoute("/learn")({
  component: LearnPage,
  head: () => ({
    meta: [
      { title: "Learn About Web3, Security and More — Revoke" },
      { name: "description", content: "Resources to help you learn about web3, security and token approvals." },
      { property: "og:title", content: "Learn — Revoke" },
      { property: "og:description", content: "Resources to help you learn about web3, security and token approvals." },
    ],
  }),
});

type Article = { title: string; body: string; href?: string };
type Section = { title: string; articles: Article[] };

const SECTIONS: Section[] = [
  {
    title: "Basics",
    articles: [
      { title: "What Is a Crypto Wallet?", body: "A crypto wallet is used to send, receive and store crypto assets. It is often also used to interact with smart contracts." },
      { title: "What Are Tokens?", body: "Tokens are digital assets that can be bought and sold. There are different kinds of tokens, like governance tokens or stablecoins." },
      { title: "What Are NFTs?", body: "NFTs are unique digital assets that can be bought and sold. Each NFT is unique, and cannot be replaced by another NFT." },
    ],
  },
  {
    title: "Token Approvals",
    articles: [
      { title: "What Are Token Approvals?", body: "Token approvals are used to give permission to a smart contract to spend your tokens on your behalf." },
      { title: "How to Revoke Token Approvals", body: "Revoking token approvals is essential to maintaining proper wallet hygiene. Learn how to revoke them." },
      { title: "Testnet Token Approvals", body: "Testnet approvals are a common way to test smart contracts and applications before deploying them." },
      { title: "What Are Permit Signatures?", body: "Permit Signatures are a way to grant approvals through gasless signatures." },
      { title: "What Is Permit2?", body: "Permit2 is a system developed by Uniswap to enable gasless approvals for every token." },
    ],
  },
  {
    title: "Security & Scams",
    articles: [
      { title: "You've Been Scammed, Now What?", body: "Scams are common in crypto and cause hundreds of millions in losses every year. Understand what to do." },
      { title: "Seed Phrase Compromise", body: "Your seed phrase is the master key to your wallet. Once compromised, there is no undo button." },
      { title: "Common Scam: Malware", body: "Malware can compromise your device in seconds regardless of your operating system." },
      { title: "Common Scam: Address Poisoning", body: "Address poisoning tries to trick you into sending money to the wrong address." },
      { title: "Common Scam: Pig Butchering", body: "Pig butchering tries to trick you into investing in a fake platform." },
      { title: "Common Scam: Recovery Scams", body: "Recovery scams are advance-fee fraud that specifically targets prior scam victims." },
    ],
  },
  {
    title: "Wallets",
    articles: [
      { title: "What Is EIP7702?", body: "EIP7702 adds smart contract functionality to a wallet — batch transactions and more." },
      { title: "What Is a Cold Wallet?", body: "A cold wallet stores private keys offline, making it more secure than a hot wallet." },
      { title: "Add a Network to Your Wallet", body: "Learn how to add Ethereum and other networks to wallets like MetaMask." },
    ],
  },
];

function LearnPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-7xl px-6 py-16">
        <h1 className="font-display font-bold text-4xl md:text-5xl leading-tight">Learn About Web3, Security and More</h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-3xl leading-relaxed">
          The world of web3 can be confusing, but it doesn't have to be. We put together a collection of resources
          to help you learn about web3, security and more. It covers the basics of web3 and then moves on to more
          advanced topics.
        </p>

        {SECTIONS.map((section) => (
          <section key={section.title} className="mt-14">
            <h2 className="font-display font-bold text-2xl md:text-3xl mb-6">{section.title}</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {section.articles.map((a) => (
                <Link
                  key={a.title}
                  to="/learn"
                  className="rounded-xl border border-border p-6 hover:border-foreground transition block"
                >
                  <div className="font-display font-bold text-lg mb-2">{a.title}</div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{a.body}</p>
                </Link>
              ))}
            </div>
          </section>
        ))}

        <div className="mt-16 border-t border-border pt-8 flex justify-end">
          <Link to="/faq" className="font-bold hover:opacity-70 transition">
            Next: Frequently Asked Questions →
          </Link>
        </div>
      </div>
    </SiteShell>
  );
}
