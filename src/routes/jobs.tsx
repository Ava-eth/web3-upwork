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
      { property: "og:url", content: "https://app.workchain.website/jobs" },
    ],
    links: [{ rel: "canonical", href: "https://app.workchain.website/jobs" }],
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
              {tab === "jobs" ? "Open jobs" : tab === "talent" ? "Talent" : "Clients"}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-muted-foreground">
              {tab === "jobs" && `${filtered.length} of ${jobs.length} opportunities`}
              {tab === "talent" && `${talent.length} freelancer profiles`}
              {tab === "clients" && `${clients.length} hiring organisations`}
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

        {/* Search scope tabs */}
        <div className="mb-8 inline-flex rounded-2xl border border-border bg-card p-1 shadow-sm">
          {(["jobs", "talent", "clients"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-xl px-4 py-2 text-sm font-bold capitalize transition ${
                tab === t
                  ? "bg-foreground text-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Filters + Results */}
        <div className="flex gap-8 xl:gap-10">
          {/* Filters Sidebar - Hidden on mobile, shown in overlay */}
          <div className="hidden lg:block lg:w-80 shrink-0">
            <div className="sticky top-20">
              <JobFilters onFilterChange={setFilters} />
            </div>
          </div>

          {/* Results */}
          <div className="flex-1 min-w-0">
            {/* Mobile Filter Button */}
            <div className="lg:hidden mb-6">
              <JobFilters onFilterChange={setFilters} />
            </div>

            {tab === "jobs" && (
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
            )}

            {tab === "talent" && (
              <div className="grid gap-5 sm:grid-cols-2">
                {talentLoading && (
                  <p className="text-sm text-muted-foreground">Searching talent…</p>
                )}
                {!talentLoading && talent.length === 0 && (
                  <div className="sm:col-span-2 rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    No freelancers match “{term || "everyone"}”.
                  </div>
                )}
                {talent.map((p) => (
                  <Link
                    key={p.address}
                    to="/profile/$address"
                    params={{ address: p.address }}
                    className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-px hover:shadow-md"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
                        {p.avatar_url && (
                          <img
                            src={p.avatar_url}
                            alt={p.display_name ?? "Freelancer avatar"}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">
                          {p.display_name || shortAddress(p.address)}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {p.title || p.tagline || shortAddress(p.address)}
                        </div>
                      </div>
                    </div>
                    {p.bio && (
                      <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">{p.bio}</p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(p.skills ?? []).slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {tab === "clients" && (
              <div className="grid gap-5 sm:grid-cols-2">
                {clientsLoading && (
                  <p className="text-sm text-muted-foreground">Searching clients…</p>
                )}
                {!clientsLoading && clients.length === 0 && (
                  <div className="sm:col-span-2 rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    No organisations match “{term || "anything"}” yet.
                  </div>
                )}
                {clients.map((o) => (
                  <Link
                    key={o.id}
                    to="/profile/$address"
                    params={{ address: o.owner_address }}
                    className="rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-px hover:shadow-md"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                        {o.logo_url && (
                          <img
                            src={o.logo_url}
                            alt={`${o.name} logo`}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold">{o.name}</div>
                        <div className="truncate text-xs text-muted-foreground">
                          {shortAddress(o.owner_address)}
                        </div>
                      </div>
                    </div>
                    {o.description && (
                      <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                        {o.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

      </section>
    </ResponsiveLayout>
  );
}
