import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { ResponsiveLayout } from "@/components/responsive-layout";
import {
  listJobsForClient,
  listProposalsForFreelancer,
  shortAddress,
} from "@/lib/marketplace";
import { UserConnectButton } from "@/components/wallet-error-modal";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — WORK CHAIN" },
      { name: "description", content: "Your posted jobs and submitted proposals on WORK CHAIN." },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { address, isConnected } = useAccount();

  const { data: postedJobs = [] } = useQuery({
    queryKey: ["client-jobs", address],
    queryFn: () => listJobsForClient(address!),
    enabled: !!address,
  });
  const { data: proposals = [] } = useQuery({
    queryKey: ["freelancer-proposals", address],
    queryFn: () => listProposalsForFreelancer(address!),
    enabled: !!address,
  });

  if (!isConnected || !address) {
    return (
      <ResponsiveLayout>
        <div className="mx-auto max-w-2xl px-4 sm:px-6 py-12 sm:py-20 text-center">
          <h1 className="font-display font-black text-3xl tracking-tight">Connect your wallet</h1>
          <p className="mt-2 text-muted-foreground">Sign in with your wallet to see your dashboard.</p>
          <div className="mt-6 flex justify-center">
            <UserConnectButton />
          </div>
        </div>
      </ResponsiveLayout>
    );
  }

  return (
    <ResponsiveLayout>
      <section className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-black text-4xl tracking-tight">Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground font-mono">{shortAddress(address)}</p>
          </div>
          <Link
            to="/profile/$address"
            params={{ address }}
            className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted transition"
          >
            View public profile
          </Link>
        </div>

        <div className="mt-10 grid md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-xl">Jobs you posted</h2>
              <Link to="/post-job" className="text-sm text-primary font-semibold hover:underline">
                + New job
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {postedJobs.map((j) => (
                <Link
                  key={j.id}
                  to="/jobs/$jobId"
                  params={{ jobId: j.id }}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/60 transition"
                >
                  <div className="flex justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{j.title}</div>
                      <div className="text-xs text-muted-foreground uppercase mt-1">{j.status}</div>
                    </div>
                    <div className="text-sm font-bold shrink-0">${Number(j.budget_usdc).toLocaleString()}</div>
                  </div>
                </Link>
              ))}
              {postedJobs.length === 0 && (
                <p className="text-sm text-muted-foreground">You haven't posted any jobs yet.</p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-xl">Your proposals</h2>
              <Link to="/jobs" className="text-sm text-primary font-semibold hover:underline">
                Find work →
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {proposals.map((p) => (
                <Link
                  key={p.id}
                  to="/jobs/$jobId"
                  params={{ jobId: p.job_id }}
                  className="block rounded-lg border border-border bg-card p-4 hover:border-primary/60 transition"
                >
                  <div className="flex justify-between gap-3">
                    <div className="text-sm text-muted-foreground line-clamp-2">{p.message}</div>
                    <div className="text-sm font-bold shrink-0">${Number(p.bid_usdc).toLocaleString()}</div>
                  </div>
                </Link>
              ))}
              {proposals.length === 0 && (
                <p className="text-sm text-muted-foreground">You haven't submitted any proposals yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </ResponsiveLayout>
  );
}
