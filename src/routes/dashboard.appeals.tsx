import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAccount } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Gavel, Shield, ExternalLink } from "lucide-react";
import { listMyAppeals, adminResolveAppeal } from "@/lib/appeals.functions";
import { useAdminAuth } from "@/hooks/use-admin-auth";
import { shortAddress } from "@/lib/marketplace";

export const Route = createFileRoute("/dashboard/appeals")({
  head: () => ({
    meta: [
      { title: "Appeals — WORK CHAIN" },
      {
        name: "description",
        content: "Track contract disputes, submit evidence and follow reviewer decisions on WORK CHAIN.",
      },
      { property: "og:title", content: "Appeals — WORK CHAIN" },
      { property: "og:description", content: "Contract disputes and reviewer decisions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AppealsPage,
});

function AppealsPage() {
  const { address } = useAccount();
  const load = useServerFn(listMyAppeals);
  const { isAdmin } = useAdminAuth();

  const { data, isLoading } = useQuery({
    queryKey: ["appeals", address],
    queryFn: () => load({ data: { viewer: address! } }),
    enabled: !!address,
  });

  const appeals = data?.appeals ?? [];

  return (
    <div>
      <div className="flex items-center gap-2">
        <Gavel className="h-5 w-5 text-primary" />
        <h1 className="font-display font-black text-3xl tracking-tight">Appeals</h1>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {data?.isAdmin
          ? "Reviewer console — every open dispute on the network."
          : "Disputes on contracts where you are the client or the assigned freelancer."}
      </p>

      {isLoading && <div className="mt-6 h-32 rounded-2xl border border-border bg-card animate-pulse" />}

      <div className="mt-6 space-y-4">
        {appeals.map((a) => (
          <AppealCard key={a.id} appeal={a} isReviewer={!!data?.isAdmin || isAdmin} />
        ))}
        {!isLoading && appeals.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            No appeals. Contracts in dispute will show up here.
          </div>
        )}
      </div>
    </div>
  );
}

type AppealRow = {
  id: string;
  job_id: string;
  status: string;
  appeal_type: string;
  reason: string;
  opened_by: string;
  client_address: string;
  freelancer_address: string | null;
  resolution: string | null;
  created_at: string;
};

function AppealCard({ appeal, isReviewer }: { appeal: AppealRow; isReviewer: boolean }) {
  const qc = useQueryClient();
  const resolve = useServerFn(adminResolveAppeal);
  const { getAuth, signing } = useAdminAuth();
  const [freelancerPct, setFreelancerPct] = useState("100");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const act = useMutation({
    mutationFn: async (status: string) => {
      const auth = await getAuth();
      const pct = Math.max(0, Math.min(100, Number(freelancerPct) || 0));
      await resolve({
        data: {
          auth,
          appealId: appeal.id,
          status,
          resolution: note.trim() || undefined,
          freelancerPaymentPercent: status === "resolved" ? pct : undefined,
          clientRefundPercent: status === "resolved" ? 100 - pct : undefined,
        },
      });
    },
    onSuccess: () => {
      setError(null);
      qc.invalidateQueries({ queryKey: ["appeals"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const resolved = appeal.status === "resolved";

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-bold uppercase">
              {appeal.appeal_type.replace(/_/g, " ")}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                resolved
                  ? "bg-emerald-500/10 text-emerald-500"
                  : "bg-destructive/10 text-destructive"
              }`}
            >
              {appeal.status.replace(/_/g, " ")}
            </span>
          </div>
          <p className="mt-3 text-sm whitespace-pre-wrap">{appeal.reason}</p>
          <div className="mt-3 text-xs text-muted-foreground">
            Client {shortAddress(appeal.client_address)} ·{" "}
            {appeal.freelancer_address ? `Freelancer ${shortAddress(appeal.freelancer_address)}` : "No freelancer assigned"}{" "}
            · Opened {new Date(appeal.created_at).toLocaleDateString()}
          </div>
        </div>
        <Link
          to="/jobs/$jobId"
          params={{ jobId: appeal.job_id }}
          className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-2 text-xs font-bold hover:bg-muted transition"
        >
          Open contract room <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {appeal.resolution && (
        <p className="mt-4 rounded-lg bg-muted p-3 text-xs">
          <strong>Decision:</strong> {appeal.resolution}
        </p>
      )}

      {isReviewer && !resolved && (
        <div className="mt-5 border-t border-border pt-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Shield className="h-4 w-4 text-primary" /> Reviewer decision
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="text-xs text-muted-foreground">Freelancer payout %</label>
            <input
              type="number"
              min={0}
              max={100}
              value={freelancerPct}
              onChange={(e) => setFreelancerPct(e.target.value)}
              className="w-24 rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Rationale shared with both parties"
              className="flex-1 min-w-[200px] rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              disabled={act.isPending || signing}
              onClick={() => act.mutate("under_review")}
              className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted transition disabled:opacity-50"
            >
              Mark under review
            </button>
            <button
              disabled={act.isPending || signing}
              onClick={() => act.mutate("resolved")}
              className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
            >
              Resolve & settle escrow
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
        </div>
      )}
    </div>
  );
}
