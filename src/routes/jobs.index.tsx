import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, useEffect } from "react";
import { Plus, Target, Clock, Search, Briefcase, RefreshCw, AlertTriangle, ShieldCheck, Zap } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { ResponsiveJobCard } from "@/components/responsive-job-card";
import { JobFilters, type FilterState } from "@/components/job-filters";
import { listJobs } from "@/lib/marketplace";
import type { ExtendedJob } from "@/lib/extended-types";

type SubTab = "most_recent" | "best_matches";

export const Route = createFileRoute("/jobs/")({
  head: () => ({
    meta: [
      { title: "Find Web3 Freelance Jobs & Remote Gigs | WorkChain" },
      { name: "description", content: "Explore verified Web3 freelance jobs, smart contract engineering, Rust, frontend dApps, AI automation, and local bounties with 0% platform fee and guaranteed escrow on WorkChain." },
      { name: "keywords", content: "web3 jobs, solidity developer gigs, smart contract jobs, remote crypto work, freelance escrow, blockchain developer jobs, WorkChain jobs" },
      { property: "og:title", content: "Find Web3 Freelance Jobs & Remote Gigs | WorkChain" },
      { property: "og:description", content: "Explore verified Web3 jobs with 0% platform commissions and guaranteed smart escrow payouts." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://workchain.website/jobs" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:creator", content: "@wrkchain" },
      { name: "twitter:title", content: "Find Web3 Freelance Jobs & Remote Gigs | WorkChain" },
      { name: "twitter:description", content: "Explore verified Web3 jobs with 0% platform commissions and guaranteed smart escrow payouts." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/jobs" }],
  }),
  errorComponent: ({ error }) => (
    <ResponsiveLayout>
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
        <h2 className="font-display font-black text-2xl text-foreground">Find Work Page</h2>
        <p className="text-sm text-muted-foreground">Unable to load job listings right now. Please try again.</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold text-xs"
        >
          Refresh Page
        </button>
      </div>
    </ResponsiveLayout>
  ),
  component: JobsFeedPage,
});

function JobsFeedPage() {
  const [subTab, setSubTab] = useState<SubTab>("most_recent");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [filters, setFilters] = useState<FilterState>({
    search: "",
    categories: [],
    jobTypes: [],
    compensationTypes: [],
    locationTypes: [],
    experienceLevels: [],
    verifiedOnly: false,
    escrowOnly: false,
  });

  const { data: jobs = [], isLoading, refetch } = useQuery({
    queryKey: ["jobs"],
    queryFn: async () => {
      try {
        const res = await listJobs();
        return Array.isArray(res) ? res : [];
      } catch (err) {
        console.error("Failed to load jobs list:", err);
        return [];
      }
    },
    staleTime: 10_000,
  });

  const filtered = useMemo(() => {
    if (!Array.isArray(jobs)) return [];
    let result = jobs as unknown as ExtendedJob[];

    if (filters.search) {
      const term = filters.search.trim().toLowerCase();
      result = result.filter((j) => {
        if (!j) return false;
        const title = (j.title || "").toLowerCase();
        const desc = (j.description || "").toLowerCase();
        const tags = Array.isArray(j.tags) ? j.tags : [];
        return title.includes(term) || desc.includes(term) || tags.some((t) => (t || "").toLowerCase().includes(term));
      });
    }

    if (filters.verifiedOnly) {
      result = result.filter((j) => Boolean(j?.company_verified));
    }

    if (filters.escrowOnly) {
      result = result.filter((j) => j?.escrow_enabled !== false);
    }

    if (filters.experienceLevels.length > 0) {
      result = result.filter((j) => j?.experience_level && filters.experienceLevels.includes(j.experience_level));
    }

    if (filters.locationTypes.length > 0) {
      result = result.filter((j) => j?.location_type && filters.locationTypes.includes(j.location_type));
    }

    if (filters.categories.length > 0) {
      const cats = filters.categories.map((c) => String(c).toLowerCase());
      result = result.filter((j) => Array.isArray(j?.tags) && j.tags.some((t) => cats.includes((t || "").toLowerCase())));
    }

    if (filters.minBudget !== undefined) {
      const minBudget = filters.minBudget;
      result = result.filter((j) => Number(j?.budget_usdc || 0) >= minBudget);
    }
    if (filters.maxBudget !== undefined) {
      const maxBudget = filters.maxBudget;
      result = result.filter((j) => Number(j?.budget_usdc || 0) <= maxBudget);
    }

    return result;
  }, [jobs, filters]);

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        
        {/* Header & Post Job CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="font-display font-black text-3xl sm:text-4xl tracking-tight text-foreground">
              Jobs You Might Like
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse verified opportunities with upfront smart escrow protection.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/post-job"
              className="inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-5 py-2.5 font-bold text-xs shadow-sm hover:opacity-90 transition"
            >
              <Plus className="h-4 w-4" /> Post a Job (0% Fee)
            </Link>
          </div>
        </div>

        {/* 2-Column Layout (Filters Left, Feed Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-8 items-start">
          
          {/* Left: Filter Sidebar */}
          <div className="lg:sticky lg:top-24"><JobFilters onFilterChange={setFilters} /></div>

          {/* Right: Job Feed with Sub-Tabs */}
          <div className="space-y-4">
            
            {/* Feed Tabs */}
            <div className="flex items-center justify-between border-b border-border pb-2 text-sm font-bold">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSubTab("most_recent")}
                  className={`pb-2 border-b-2 transition ${
                    subTab === "most_recent"
                      ? "border-primary text-primary font-bold"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" /> Most Recent ({filtered.length})
                  </span>
                </button>

                <button
                  onClick={() => setSubTab("best_matches")}
                  className={`pb-2 border-b-2 transition ${
                    subTab === "best_matches"
                      ? "border-primary text-primary font-bold"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Target className="h-4 w-4" /> Best Matches
                  </span>
                </button>
              </div>

              <span className="text-xs text-muted-foreground font-mono hidden sm:inline">
                On-Chain Escrow Protected
              </span>
            </div>

            {/* Jobs List */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-40 rounded-3xl border border-border bg-card/60 animate-pulse p-6 space-y-3">
                    <div className="h-4 bg-muted rounded w-1/3" />
                    <div className="h-6 bg-muted rounded w-2/3" />
                    <div className="h-4 bg-muted rounded w-full" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-border bg-card/40 p-12 text-center space-y-3">
                <Briefcase className="h-10 w-10 text-muted-foreground mx-auto" />
                <h3 className="font-bold text-lg text-foreground">No jobs match your active filters</h3>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Try adjusting your search terms or clearing some filters to see more listings.
                </p>
                <button
                  onClick={() => refetch()}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold hover:bg-muted cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh List
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filtered.map((job) => (
                  <ResponsiveJobCard key={job.id} job={job} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}
