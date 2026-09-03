import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAccount } from "wagmi";
import {
  Navigation, MapPin, Plus, Lock, ShieldCheck, Award, AlertTriangle,
  Clock, CheckCircle2, DollarSign, Filter, ArrowRight
} from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { ErrandMapCard } from "@/components/errand-map-card";
import { listJobs } from "@/lib/marketplace";
import { getUserAbstractStakingStatus } from "@/lib/staking-perks";
import type { ExtendedJob } from "@/lib/extended-types";

export const Route = createFileRoute("/errands")({
  head: () => ({
    meta: [
      { title: "Local Errands & Real-World Bounties | WorkChain" },
      { name: "description", content: "On-demand local tasks, real-world deliveries, and rapid physical bounties settled via WORK escrow with cryptographic video proofs on WorkChain L2." },
      { name: "keywords", content: "local errands, physical bounties, on-demand delivery, crypto gig work, real-world tasks, WorkChain errands, video proof escrow" },
      { property: "og:title", content: "Local Errands & Real-World Bounties | WorkChain" },
      { property: "og:description", content: "On-demand physical tasks, local deliveries, and real-world bounties settled via smart contract escrow on WorkChain." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://workchain.website/errands" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:title", content: "Local Errands & Real-World Bounties | WorkChain" },
      { name: "twitter:description", content: "On-demand physical tasks, local deliveries, and real-world bounties settled via smart contract escrow on WorkChain." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/errands" }],
  }),
  component: ErrandsPage,
});

function ErrandsPage() {
  const { address, isConnected } = useAccount();
  const [filterPriority, setFilterPriority] = useState<string>("all");

  const { data: stakingStatus } = useQuery({
    queryKey: ["abstract-staking-status", address],
    queryFn: () => getUserAbstractStakingStatus(address!),
    enabled: !!address,
  });

  const { data: allJobs = [], isLoading } = useQuery({
    queryKey: ["jobs"],
    queryFn: listJobs,
  });

  // Errands are jobs tagged with 'errand' or job_type 'errand'
  const errands = (allJobs as unknown as ExtendedJob[]).filter(
    (j) =>  (j.job_type as string) === "errand"  || j.tags?.some((t) => t.toLowerCase() === "errand" || t.toLowerCase() === "bounty")
  );

  const isPremium = Boolean(stakingStatus?.isPro);

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div>

            <h1 className="mt-2 font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
              Local Errands &amp; Physical Bounties
            </h1>
            <p className="mt-1 text-sm text-muted-foreground max-w-2xl">
              On-demand real-world tasks, physical deliveries, and rapid errands protected by WorkChain on-chain WORK escrow.
            </p>
          </div>

          <div>
            {isPremium ? (
              <Link
                to="/post-job" 
                className="inline-flex items-center gap-2 rounded-2xl bg-primary text-primary-foreground px-5 py-3 font-bold text-sm shadow-md hover:opacity-95 transition"
              >
                <Plus className="h-4 w-4" /> Post an Errand (WORK Escrow)
              </Link>
            ) : (
              <Link
                to="/dashboard/staking"
                className="inline-flex items-center gap-2 rounded-2xl bg-muted border border-border text-foreground px-5 py-3 font-bold text-sm hover:bg-muted/80 transition"
              >
                <Lock className="h-4 w-4 text-amber-500" /> Unlock Errand Posting (Premium)
              </Link>
            )}
          </div>
        </div>

        {/* Premium Unlock Banner for Non-Premium Users */}
        {!isPremium && (
          <div className="rounded-3xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-card to-background p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-600 border border-amber-500/30 shrink-0">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <div className="font-bold text-base text-foreground flex items-center gap-2">
                  <span>Errands Unlock with Premium Mode</span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-600">Pro Member (Stake WORK + KYC)</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                  Posting local physical errands is open to all community members (both freelancers and clients) who have active Pro membership (Pro Member (Stake WORK + KYC)).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 w-full md:w-auto">
              <Link
                to="/dashboard/staking"
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-white px-5 py-2.5 text-xs font-bold shadow hover:bg-amber-600 transition"
              >
                Stake WORK to Unlock <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Errands List Feed */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-lg text-foreground flex items-center gap-2">
              <Navigation className="h-4 w-4 text-primary" /> Active Local Errands ({errands.length})
            </h2>
            <span className="text-xs text-muted-foreground font-mono">
              Settlement: Native WORK Token Escrow
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-40 rounded-2xl border border-border bg-card animate-pulse" />
              ))}
            </div>
          ) : errands.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-card/50 p-12 text-center space-y-3">
              <Navigation className="h-10 w-10 text-muted-foreground mx-auto" />
              <h3 className="font-bold text-lg text-foreground">No active errands right now</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Be the first to post an on-demand physical task or errand with WORK token escrow on WorkChain Testnet.
              </p>
              {isPremium && (
                <Link
                  to="/post-job" 
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" /> Post First Errand
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {errands.map((e) => (
                <ErrandMapCard key={e.id} job={e} />
              ))}
            </div>
          )}
        </div>
      </section>
    </ResponsiveLayout>
  );
}
