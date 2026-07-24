import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Rocket, Trophy, Users, Sparkles, Plus } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { listCampaigns, CATEGORY_LABEL } from "@/lib/chainhub";
import { useAccount } from "wagmi";

export const Route = createFileRoute("/chainhub")({
  head: () => ({
    meta: [
      { title: "ChainHub — Community Growth Platform | WORK CHAIN" },
      { name: "description", content: "Discover campaigns, quests, bounties and community missions from Web3 organizations. Earn USDC, tokens, NFTs, XP and reputation." },
      { property: "og:title", content: "ChainHub — Community Growth Platform" },
      { property: "og:description", content: "Complete tasks, earn rewards, build on-chain reputation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChainHubPage,
});

function ChainHubPage() {
  const { address } = useAccount();
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["chainhub", "campaigns", "active"],
    queryFn: () => listCampaigns({ status: "active" }),
  });

  return (
    <ResponsiveLayout>
      {/* Hero */}
      <section className="border-b border-border bg-gradient-to-b from-primary/5 to-transparent">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-14 md:py-20">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary mb-3">
            <Sparkles className="h-4 w-4" /> ChainHub · Community Layer
          </div>
          <h1 className="font-display font-black text-4xl md:text-6xl leading-tight max-w-3xl">
            Grow your Web3 community. Reward every contribution.
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
            Campaigns, quests, bounties, ambassador programs and hackathons — all powered by wallet-native reputation and on-chain rewards.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/chainhub/create" className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-foreground text-background font-semibold hover:opacity-90 transition">
              <Plus className="h-4 w-4" /> Launch a campaign
            </Link>
            {address && (
              <Link to="/profile/$address" params={{ address }} className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-border font-semibold hover:bg-muted transition">
                <Trophy className="h-4 w-4" /> My reputation
              </Link>
            )}
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl">
            {[
              { icon: Rocket, label: "Publish", text: "Bounties, quests, hackathons, missions" },
              { icon: Users, label: "Engage", text: "Video, PRs, translations, testing, research" },
              { icon: Trophy, label: "Reward", text: "USDC, tokens, NFTs, XP, roles, whitelists" },
            ].map(({ icon: Icon, label, text }) => (
              <div key={label} className="rounded-lg border border-border bg-card p-4">
                <Icon className="h-5 w-5 text-primary" />
                <div className="mt-2 font-semibold text-sm">{label}</div>
                <div className="text-xs text-muted-foreground mt-1">{text}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Campaigns */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-display font-black text-2xl md:text-3xl">Active campaigns</h2>
          <span className="text-sm text-muted-foreground">{campaigns.length} live</span>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-52 rounded-lg border border-border bg-muted/40 animate-pulse" />
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-12 text-center">
            <Rocket className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="mt-3 font-semibold">No active campaigns yet</p>
            <p className="text-sm text-muted-foreground">Be the first — launch a campaign from your workspace.</p>
            <Link to="/chainhub/create" className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-md bg-foreground text-background text-sm font-semibold">
              <Plus className="h-4 w-4" /> Create campaign
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {campaigns.map((c) => (
              <Link
                key={c.id}
                to="/chainhub/$campaignId"
                params={{ campaignId: c.id }}
                className="group rounded-lg border border-border bg-card p-5 hover:border-primary transition"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary">{CATEGORY_LABEL[c.category]}</span>
                  <span className="text-xs text-muted-foreground">{c.submission_count} subs</span>
                </div>
                <h3 className="mt-2 font-display font-bold text-lg group-hover:text-primary transition">{c.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{c.description}</p>
                <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-sm">
                  <span className="font-semibold">${Number(c.reward_pool_usdc).toLocaleString()} pool</span>
                  <span className="text-muted-foreground">{c.participant_count} joined</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </ResponsiveLayout>
  );
}
