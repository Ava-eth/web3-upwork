import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { Plus } from "lucide-react";
import { listJobsForClient } from "@/lib/marketplace";

export const Route = createFileRoute("/dashboard/jobs")({
  head: () => ({
    meta: [
      { title: "My jobs — WORK CHAIN" },
      { name: "description", content: "Manage the jobs you posted and their escrow state." },
      { property: "og:title", content: "My jobs — WORK CHAIN" },
      { property: "og:description", content: "Manage the jobs you posted and their escrow state." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardJobs,
});

function DashboardJobs() {
  const { address } = useAccount();
  const { data: jobs = [] } = useQuery({
    queryKey: ["client-jobs", address],
    queryFn: () => listJobsForClient(address!),
    enabled: !!address,
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Posted jobs</h1>
          <p className="mt-1 text-sm text-muted-foreground">Jobs you've posted, in every status.</p>
        </div>
        <Link to="/post-job" search={{ type: "freelance" }}
          className="inline-flex items-center gap-1.5 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition">
          <Plus className="h-4 w-4" /> New job
        </Link>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card divide-y divide-border">
        {jobs.length === 0 && <div className="p-8 text-sm text-muted-foreground text-center">You haven't posted any jobs yet.</div>}
        {jobs.map((j) => (
          <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }}
            className="flex items-start justify-between gap-4 p-4 hover:bg-muted/40 transition">
            <div className="min-w-0">
              <div className="font-semibold">{j.title}</div>
              <div className="mt-1 text-xs text-muted-foreground uppercase">{j.status} · {j.views} views</div>
            </div>
            <div className="text-sm font-bold shrink-0">
              {j.contract_type === "hourly"
                ? `$${j.hourly_rate_min}-${j.hourly_rate_max}/hr`
                : `$${Number(j.budget_usdc ?? 0).toLocaleString()}`}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
