import { createFileRoute } from "@tanstack/react-router";
import { Link2, ScanSearch, Ban } from "lucide-react";
import { useAccount } from "wagmi";
import { SiteShell } from "@/components/site-layout";
import { openWalletError } from "@/components/wallet-error-modal";
import { FaqAccordion } from "@/components/faq-accordion";
import demoVideo from "@/assets/demo.mp4.asset.json";


export const Route = createFileRoute("/")({
  component: HomePage,
});


function HomePage() {
  return (
    <SiteShell>
      <Hero />
      <HowTo />
      <WhyUse />
      <Faq />
    </SiteShell>
  );
}

function Faq() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-4xl px-6 py-20">
        <h2 className="font-display font-bold text-3xl md:text-5xl">Frequently Asked Questions.</h2>
        <div className="mt-10">
          <FaqAccordion />
        </div>
      </div>
    </section>
  );
}

function Hero() {
  const { isConnected } = useAccount();

  const handleGetStarted = () => {
    openWalletError();
  };

  return (
    <section className="mx-auto max-w-7xl px-6 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-start">
      <div>
        <h1 className="font-display font-bold text-5xl md:text-6xl leading-[1.05] tracking-tight">
          Take Back Control of Your Wallet.
        </h1>
        <p className="mt-8 text-lg text-muted-foreground max-w-xl leading-relaxed">
          When using dapps like Uniswap or OpenSea you have to grant them permission
          to spend your tokens and NFTs. This is called a token approval. If you
          don't revoke these approvals, the dapp can spend your tokens forever.
          Take back control by revoking your approvals.
        </p>
        <div className="mt-10">
          <button
            onClick={handleGetStarted}
            className="rounded-md bg-foreground text-background px-8 py-3.5 text-base font-bold hover:opacity-90 transition"
          >
            {isConnected ? "Continue" : "Get Started"}
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-[#f5b544] p-4 md:p-6 aspect-[4/3] flex items-center justify-center overflow-hidden">
        <video
          src={demoVideo.url}
          autoPlay
          muted
          loop
          playsInline
          className="w-full h-full rounded-lg shadow-2xl object-cover bg-background"
        />
      </div>
    </section>
  );
}

function HowTo() {
  const steps = [
    { icon: Link2, title: "1. Connect", body: "Click Connect Wallet on the top right or enter an address in the search bar." },
    { icon: ScanSearch, title: "2. Inspect", body: "Inspect your approvals by using the network selection, sorting and filtering options." },
    { icon: Ban, title: "3. Revoke", body: "Revoke the approvals that you no longer use to prevent unauthorized transfers of funds." },
  ];
  return (
    <section className="bg-surface text-surface-foreground">
      <div className="mx-auto max-w-7xl px-6 py-20">
        <h2 className="font-display font-bold text-3xl md:text-4xl text-center">How To Revoke Your Approvals.</h2>
        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {steps.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-xl bg-background text-foreground p-6">
              <Icon className="h-6 w-6 mb-4" />
              <h3 className="font-display font-bold text-xl mb-2">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyUse() {
  const reasons = [
    {
      title: "1. Use Revoke periodically.",
      body: "It is always good to limit your approvals whenever you are not actively using a dapp, especially for NFT marketplaces. This reduces the risk of losing your funds to hacks or exploits and can also help mitigate the damage of phishing scams.",
    },
    {
      title: "2. Use Revoke after getting scammed.",
      body: "Very often, scammers try to trick you into granting them an approval to your funds. Sort your approvals by most recent to find out which approvals are to blame and revoke them to prevent further damage. Unfortunately it is not possible to recover funds that have already been stolen.",
    },
    {
      title: "3. Use the Revoke browser extension.",
      body: "Prevention is better than mitigation. The Revoke browser extension warns you when you're about to sign something potentially harmful. This can save you from phishing scams by making you think twice about what you're doing.",
    },
  ];
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-4xl px-6 py-20">
        <h2 className="font-display font-bold text-3xl md:text-5xl">Why You Should Use Revoke.</h2>
        <div className="mt-10 flex flex-col gap-8">
          {reasons.map((r) => (
            <div key={r.title}>
              <h3 className="font-display font-bold text-xl md:text-2xl">{r.title}</h3>
              <p className="mt-2 text-muted-foreground leading-relaxed">{r.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
