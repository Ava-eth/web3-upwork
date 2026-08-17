import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { ResponsiveJobCard } from "@/components/responsive-job-card";
import { JobFilters, type FilterState } from "@/components/job-filters";
import { listJobs, searchTalent, searchClients, shortAddress } from "@/lib/marketplace";
import type { ExtendedJob } from "@/lib/extended-types";
import { useAccountRole } from "@/hooks/use-account-role";

type Tab = "jobs" | "talent" | "clients";



export const Route = createFileRoute("/jobs")({
  head: () => ({
    meta: [
      { title: "Browse jobs — WORK CHAIN" },
      { name: "description", content: "Browse open Web3 freelance jobs. Filter by skill, budget, and category." },
      { property: "og:title", content: "Browse jobs — WORK CHAIN" },
      { property: "og:url", content: "/jobs" },
    ],
    links: [{ rel: "canonical", href: "/jobs" }],
  }),
  component: JobsPage,
});

function JobsPage() {
  const role = useAccountRole();
  const [filters, setFilters] = useState<FilterState>({

    search: '',
    categories: [],
    jobTypes: [],
    compensationTypes: [],
    locationTypes: [],
    experienceLevels: [],
    verifiedOnly: false,
    escrowOnly: false
  });

  const [tab, setTab] = useState<Tab>("jobs");
  const term = filters.search.trim();

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["jobs"],
    queryFn: listJobs,
  });

  const { data: talent = [], isLoading: talentLoading } = useQuery({
    queryKey: ["search-talent", term],
    queryFn: () => searchTalent(term),
    enabled: tab === "talent",
  });

  const { data: clients = [], isLoading: clientsLoading } = useQuery({
    queryKey: ["search-clients", term],
    queryFn: () => searchClients(term),
    enabled: tab === "clients",
  });


  const filtered = useMemo(() => {
    let result = jobs as unknown as ExtendedJob[];

    // Search filter
    if (filters.search) {
      const term = filters.search.trim().toLowerCase();
      result = result.filter(
        (j) =>
          j.title.toLowerCase().includes(term) ||
          j.description.toLowerCase().includes(term) ||
          j.tags.some((t) => t.toLowerCase().includes(term)),
      );
    }

    // Verified only
    if (filters.verifiedOnly) {
      result = result.filter(j => j.company_verified);
    }

    // Escrow only
    if (filters.escrowOnly) {
      result = result.filter(j => j.escrow_enabled);
    }

    // Job types
    if (filters.jobTypes.length > 0) {
      result = result.filter(j => filters.jobTypes.includes(j.job_type));
    }

    // Categories (matched against tags)
    if (filters.categories.length > 0) {
      const cats = filters.categories.map((c) => String(c).toLowerCase());
      result = result.filter((j) => j.tags?.some((t) => cats.includes(t.toLowerCase())));
    }

    // Budget range
    if (filters.minBudget !== undefined) {
      result = result.filter(j => j.budget_usdc >= filters.minBudget!);
    }
    if (filters.maxBudget !== undefined) {
      result = result.filter(j => j.budget_usdc <= filters.maxBudget!);
    }

    // Location types
    if (filters.locationTypes.length > 0) {
      result = result.filter(j => j.location_type && filters.locationTypes.includes(j.location_type));
    }

    // Experience levels
    if (filters.experienceLevels.length > 0) {
      result = result.filter(j => j.experience_level && filters.experienceLevels.includes(j.experience_level));
    }

    return result;
  }, [jobs, filters]);

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-14">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h1 className="font-display font-black text-3xl sm:text-4xl md:text-5xl tracking-tight">
              Open jobs
            </h1>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              {filtered.length} of {jobs.length} opportunities
            </p>
          </div>
          {role.isFreelancer ? (
            <Link
              to="/dashboard/proposals"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-bold shadow-sm transition hover:-translate-y-px hover:shadow-md"
            >
              My proposals
            </Link>
          ) : (
            <Link
              to="/post-job"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-foreground text-background px-4 py-2.5 text-sm font-bold hover:opacity-90 transition"
            >
              <Plus className="h-4 w-4" /> Post a job
            </Link>
          )}

        </div>

        {/* Filters + Jobs Grid */}
        <div className="flex gap-8 xl:gap-10">
          {/* Filters Sidebar - Hidden on mobile, shown in overlay */}
          <div className="hidden lg:block lg:w-80 shrink-0">
            <div className="sticky top-20">
              <JobFilters onFilterChange={setFilters} />
            </div>
          </div>

          {/* Jobs List */}
          <div className="flex-1 min-w-0">
            {/* Mobile Filter Button */}
            <div className="lg:hidden mb-6">
              <JobFilters onFilterChange={setFilters} />
            </div>

            {/* Job Cards */}
            <div className="space-y-5 sm:space-y-6">
              {isLoading && (
                <div className="text-center py-12">
                  <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-muted-foreground text-sm">Loading jobs…</p>
                </div>
              )}
              
              {!isLoading && filtered.length === 0 && (
                <div className="rounded-xl border border-dashed border-border p-8 sm:p-12 text-center">
                  <p className="text-muted-foreground mb-4">No jobs match your filters.</p>
                  {!role.isFreelancer && (
                    <Link
                      to="/post-job"
                      className="inline-block text-primary font-semibold hover:underline"
                    >
                      Be the first to post one →
                    </Link>
                  )}

                </div>
              )}
              
              {filtered.map((job) => (
                <ResponsiveJobCard key={job.id} job={job} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}
