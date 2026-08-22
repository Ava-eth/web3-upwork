import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { listProposalsForFreelancer } from "@/lib/marketplace";

export const Route = createFileRoute("/dashboard/proposals")({
  head: () => ({
    meta: [
      { title: "My proposals — WORK CHAIN" },
      { name: "description", content: "Track the jobs you applied to and their status." },
      { property: "og:title", content: "My proposals — WORK CHAIN" },
      { property: "og:description", content: "Track the jobs you applied to and their status." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardProposals,
});

function DashboardProposals() {
  const { address } = useAccount();
  const { data: proposals = [] } = useQuery({
    queryKey: ["freelancer-proposals", address],
    queryFn: () => listProposalsForFreelancer(address!),
    enabled: !!address,
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">My proposals</h1>
          <p className="mt-1 text-sm text-muted-foreground">Proposals you've sent to open jobs.</p>
        </div>
        <Link to="/jobs" className="text-sm font-semibold text-primary hover:underline">Find work →</Link>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card divide-y divide-border">
        {proposals.length === 0 && <div className="p-8 text-sm text-muted-foreground text-center">No proposals yet.</div>}
        {proposals.map((p) => (
          <Link key={p.id} to="/jobs/$jobId" params={{ jobId: p.job_id }}
            className="flex items-start justify-between gap-4 p-4 hover:bg-muted/40 transition">
            <div className="min-w-0">
              <div className="text-sm text-muted-foreground line-clamp-2">{p.message}</div>
              <div className="mt-1 text-xs uppercase font-semibold">{p.status}</div>
            </div>
            <div className="text-sm font-bold shrink-0">${Number(p.bid_usdc).toLocaleString()}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
