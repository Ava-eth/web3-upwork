import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { BadgeCheck, Star, Trophy } from "lucide-react";
import { getReputation, listSubmissions } from "@/lib/chainhub";

export const Route = createFileRoute("/dashboard/chainhub")({
  head: () => ({
    meta: [
      { title: "ChainHub console — WORK CHAIN" },
      { name: "description", content: "Publish and review ChainHub quests for your organisation." },
      { property: "og:title", content: "ChainHub console — WORK CHAIN" },
      { property: "og:description", content: "Publish and review ChainHub quests for your organisation." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: DashboardChainhub,
});

function DashboardChainhub() {
  const { address } = useAccount();

  const { data: rep } = useQuery({
    queryKey: ["reputation", address],
    queryFn: () => getReputation(address!),
    enabled: !!address,
  });
  const { data: subs = [] } = useQuery({
    queryKey: ["my-submissions", address],
    queryFn: () => listSubmissions({ submitter_address: address! }),
    enabled: !!address,
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">ChainHub activity</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your community contributions, XP and submissions.</p>
        </div>
        <Link to="/chainhub" className="text-sm font-semibold text-primary hover:underline">Browse campaigns →</Link>
      </div>

      <div className="mt-8 grid sm:grid-cols-4 gap-3">
        <Stat label="XP" value={rep?.xp ?? 0} icon={<BadgeCheck className="h-4 w-4" />} />
        <Stat label="Stars" value={rep?.stars ?? 0} icon={<Star className="h-4 w-4" />} />
        <Stat label="Level" value={rep?.community_level ?? 1} icon={<Trophy className="h-4 w-4" />} />
        <Stat label="Tasks done" value={rep?.tasks_completed ?? 0} icon={<Trophy className="h-4 w-4" />} />
      </div>

      <div className="mt-10">
        <h2 className="font-bold text-xl">Your submissions</h2>
        <div className="mt-4 rounded-2xl border border-border bg-card divide-y divide-border">
          {subs.length === 0 && <div className="p-8 text-sm text-muted-foreground text-center">No submissions yet.</div>}
          {subs.map((s) => (
            <div key={s.id} className="flex items-start justify-between gap-4 p-4">
              <div className="min-w-0">
                <div className="text-sm font-semibold line-clamp-1">{s.proof_text ?? s.proof_url ?? "Submission"}</div>
                <div className="mt-1 text-xs text-muted-foreground">{new Date(s.created_at).toLocaleDateString()}</div>
              </div>
              <span className={`text-xs font-bold uppercase px-2 py-1 rounded ${
                s.status === "approved" ? "bg-success/10 text-success"
                : s.status === "rejected" ? "bg-destructive/10 text-destructive"
                : "bg-muted text-muted-foreground"
              }`}>{s.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: React.ReactNode; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-xs uppercase font-bold text-muted-foreground">{icon}{label}</div>
      <div className="mt-2 text-2xl font-black tracking-tight">{value}</div>
    </div>
  );
}
