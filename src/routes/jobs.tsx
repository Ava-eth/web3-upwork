import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, Plus } from "lucide-react";
import { SiteShell } from "@/components/site-layout";
import { listJobs, shortAddress } from "@/lib/marketplace";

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
  const [q, setQ] = useState("");
  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ["jobs"],
    queryFn: listJobs,
  });

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return jobs;
    return jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(term) ||
        j.description.toLowerCase().includes(term) ||
        j.tags.some((t) => t.toLowerCase().includes(term)),
    );
  }, [jobs, q]);

  return (
    <SiteShell>
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-black text-4xl md:text-5xl tracking-tight">Open jobs</h1>
            <p className="mt-2 text-muted-foreground">{jobs.length} live opportunities across Web3.</p>
          </div>
          <Link
            to="/post-job"
            className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-4 py-2.5 text-sm font-bold hover:opacity-90 transition"
          >
            <Plus className="h-4 w-4" /> Post a job
          </Link>
        </div>

        <div className="mt-8 flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            className="w-full bg-transparent outline-none text-sm"
            placeholder="Search by title, tag, or keyword"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="mt-8 space-y-4">
          {isLoading && <div className="text-muted-foreground text-sm">Loading jobs…</div>}
          {!isLoading && filtered.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <p className="text-muted-foreground">No jobs match your search yet.</p>
              <Link to="/post-job" className="mt-4 inline-block text-primary font-semibold hover:underline">
                Be the first to post one →
              </Link>
            </div>
          )}
          {filtered.map((job) => (
            <Link
              key={job.id}
              to="/jobs/$jobId"
              params={{ jobId: job.id }}
              className="block rounded-xl border border-border bg-card p-6 hover:border-primary/60 transition"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-bold text-xl">{job.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground line-clamp-2">{job.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {job.tags.map((t) => (
                      <span key={t} className="text-xs rounded-full bg-muted px-2 py-1 font-medium">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-2xl font-black">${Number(job.budget_usdc).toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">USDC</div>
                  <div className="mt-3 text-xs text-muted-foreground font-mono">
                    {shortAddress(job.client_address)}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
