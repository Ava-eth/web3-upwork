import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Server, ShieldCheck, Users } from "lucide-react";
import { getValidatorSet, VALIDATOR_MIN_STAKE } from "@/lib/validators";
import { getChainStatus, L2, truncateHash } from "@/lib/l2-chain";
import { ChainStatusPill } from "@/components/chain-status-pill";
import { formatWork } from "@/lib/staking";

export const Route = createFileRoute("/chain/validators")({
  head: () => ({
    meta: [
      { title: "WorkChain Validators & Sequencer Status" },
      { name: "description", content: "See the WorkChain validator set, WORK stake weight, voting power and live sequencer health for the OP Stack devnet." },
      { property: "og:title", content: "WorkChain Validators & Sequencer Status" },
      { property: "og:description", content: "Validator set, stake weight and sequencer uptime on the WorkChain L2." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://workchain.website/chain/validators" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/chain/validators" }],
  }),
  component: ValidatorsPage,
});

function ValidatorsPage() {
  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ["chain-status"],
    queryFn: getChainStatus,
    refetchInterval: 10_000,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["validator-set"],
    queryFn: getValidatorSet,
  });

  const validators = data?.validators ?? [];
  const active = validators.filter((v) => v.eligible);

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <Server className="h-4 w-4" /> Sequencer
          </div>
          <div className="mt-2"><ChainStatusPill status={status} loading={statusLoading} /></div>
          <div className="mt-2 text-xs text-muted-foreground">
            Head {status?.blockNumber !== undefined ? `#${status.blockNumber}` : "—"} · block time{" "}
            {status?.blockTimeSeconds !== undefined ? `${status.blockTimeSeconds}s` : "—"}
          </div>
        </div>
        <Stat icon={<ShieldCheck className="h-4 w-4" />} label="Active validators" value={String(active.length)} hint={`≥ ${VALIDATOR_MIN_STAKE.toLocaleString()} WORK staked`} />
        <Stat icon={<Users className="h-4 w-4" />} label="Total staked" value={formatWork(data?.totalStaked ?? 0)} hint="Across all stakers" />
      </div>

      <section className="rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-bold">Validator set</h2>
            <p className="text-xs text-muted-foreground">Ranked by WORK stake weight on {L2.name}.</p>
          </div>
          <Link to="/dashboard/staking" className="rounded-md bg-foreground text-background px-3.5 py-2 text-xs font-bold">
            Stake to validate
          </Link>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-12 rounded bg-muted animate-pulse" />)}</div>
        ) : validators.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted-foreground">
            No WORK staked yet. The first stakers form the genesis validator set.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {validators.map((v, i) => (
              <li key={v.address} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="w-6 text-xs font-bold text-muted-foreground">{i + 1}</span>
                <Link
                  to="/profile/$address"
                  params={{ address: v.address }}
                  className="min-w-0 flex-1 truncate text-sm font-semibold hover:text-primary transition"
                >
                  {v.display_name || truncateHash(v.address, 6)}
                </Link>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    v.eligible ? "bg-emerald-500/15 text-emerald-600" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {v.eligible ? "Active" : "Below threshold"}
                </span>
                <span className="text-sm font-mono">{formatWork(v.staked)}</span>
                <span className="w-16 text-right text-xs text-muted-foreground">{v.votingPowerPct.toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{icon}{label}</div>
      <div className="mt-2 font-display font-black text-lg">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
    </div>
  );
}
