import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAccount } from "wagmi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Coins, Lock, Timer, Wallet, ShieldCheck, History, RefreshCw } from "lucide-react";
import {
  getStakePosition, stakeWork, requestUnstake, cancelUnstake, claimUnstaked,
  tierForStake, formatWork, timeUntil, STAKING_TIERS, UNBONDING_DAYS, MIN_STAKE,
  type StakeEvent,
} from "@/lib/staking";

export const Route = createFileRoute("/dashboard/staking")({
  head: () => ({
    meta: [
      { title: "WORK Staking — WORK CHAIN" },
      { name: "description", content: "Stake WORK to unlock reputation tiers, unstake with a 7-day unbonding period, and track your full staking position." },
      { property: "og:title", content: "WORK Staking — WORK CHAIN" },
      { property: "og:description", content: "Stake and unstake WORK, track pending unbonding, and see every staking event for your wallet." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StakingPage,
});

function StakingPage() {
  const { address } = useAccount();
  const qc = useQueryClient();
  const [stakeAmount, setStakeAmount] = useState("");
  const [unstakeAmount, setUnstakeAmount] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: position, isLoading } = useQuery({
    queryKey: ["stake-position", address],
    queryFn: () => getStakePosition(address!),
    enabled: !!address,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["stake-position", address] });
    qc.invalidateQueries({ queryKey: ["profile", address] });
  };

  const run = async (fn: () => Promise<unknown>, success: string) => {
    if (!address) return;
    setBusy(true);
    try {
      await fn();
      toast.success(success);
      setStakeAmount("");
      setUnstakeAmount("");
      refresh();
    } catch (e: any) {
      toast.error(e?.message ?? "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  if (isLoading || !position) {
    return <div className="h-64 rounded-2xl border border-border bg-card animate-pulse" />;
  }

  const { current, next } = tierForStake(position.staked);
  const progress = next ? Math.min(100, (position.staked / next.threshold) * 100) : 100;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight">WORK Staking & Reputation</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-600">
              ● Abstract Self-Custody
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Non-custodial staking on WorkChain L2. You retain 100% custody of your WORK tokens in your wallet.
          </p>
        </div>
        <button
          onClick={refresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card hover:bg-muted text-xs font-semibold transition shrink-0 shadow-sm"
        >
          <RefreshCw className="h-3.5 w-3.5 text-primary" />
          <span>Sync Live L2 Balance</span>
        </button>
      </header>

      {/* Non-Custodial Staking Banner */}
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5 flex items-start gap-3.5">
        <div className="p-2 rounded-xl bg-primary/20 text-primary shrink-0 mt-0.5">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="space-y-1 text-xs">
          <div className="font-bold text-foreground text-sm flex items-center gap-2">
            Abstract Staking (Self-Custodial Verification)
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Your WORK tokens never leave your wallet. Tier privileges, job application unlocking, KYC attestation, and fee refunds activate automatically based on your live verified on-chain holdings.
            <strong> Note:</strong> If your wallet balance drops below a tier threshold (e.g. by transferring tokens), privileges deactivate immediately.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<Wallet className="h-4 w-4" />} label="Liquid WORK" value={formatWork(position.balance)} />
        <StatCard icon={<Lock className="h-4 w-4" />} label="Staked" value={formatWork(position.staked)} />
        <StatCard icon={<Timer className="h-4 w-4" />} label="Unbonding" value={formatWork(position.unstaking)} />
        <StatCard icon={<Coins className="h-4 w-4" />} label="Claimable" value={formatWork(position.claimable)} />
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span className="font-bold">{current ? current.name : "No tier yet"}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {next ? `${formatWork(next.threshold - position.staked)} to ${next.name}` : "Top tier reached"}
          </span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-4 grid sm:grid-cols-3 gap-3">
          {STAKING_TIERS.map((t) => {
            const unlocked = position.staked >= t.threshold;
            return (
              <div key={t.key} className={`rounded-xl border p-3 ${unlocked ? "border-primary bg-primary/5" : "border-border"}`}>
                <div className="text-sm font-bold">{t.name}</div>
                <div className="text-xs text-muted-foreground">{t.threshold.toLocaleString()} WORK</div>
                <ul className="mt-2 space-y-1">
                  {t.benefits.map((b) => (
                    <li key={b} className="text-xs text-muted-foreground">• {b}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <ActionCard
          title="Stake WORK"
          hint={`Minimum ${MIN_STAKE} WORK. Staked WORK counts toward your reputation immediately.`}
          value={stakeAmount}
          onChange={setStakeAmount}
          max={position.balance}
          cta="Stake"
          disabled={busy || position.balance <= 0}
          onSubmit={() => run(() => stakeWork(address!, Number(stakeAmount)), "Stake confirmed.")}
        />
        <ActionCard
          title="Unstake WORK"
          hint={`Unstaked WORK unbonds for ${UNBONDING_DAYS} days before it can be claimed.`}
          value={unstakeAmount}
          onChange={setUnstakeAmount}
          max={position.staked}
          cta="Request unstake"
          disabled={busy || position.staked <= 0}
          onSubmit={() => run(() => requestUnstake(address!, Number(unstakeAmount)), "Unstake requested.")}
        />
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="font-bold">Unbonding positions</h2>
          <button
            onClick={() => run(() => claimUnstaked(address!), "Claimed to your liquid balance.")}
            disabled={busy || position.claimable <= 0}
            className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold disabled:opacity-40"
          >
            Claim {formatWork(position.claimable)}
          </button>
        </div>
        {position.pending.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No pending unstake requests.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {position.pending.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <div className="font-semibold text-sm">{formatWork(e.amount)}</div>
                  <div className="text-xs text-muted-foreground">
                    {e.unlock_at ? timeUntil(e.unlock_at) : "Pending"}
                  </div>
                </div>
                <button
                  onClick={() => run(() => cancelUnstake(e.id, address!), "Unstake cancelled — WORK re-staked.")}
                  disabled={busy}
                  className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted disabled:opacity-40"
                >
                  Cancel & re-stake
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-bold"><History className="h-4 w-4" /> Staking history</h2>
        {position.events.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No staking activity yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {position.events.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="font-medium">{eventLabel(e)}</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(e.created_at).toLocaleDateString()} · {e.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function eventLabel(e: StakeEvent) {
  const label =
    e.action === "stake" ? "Staked" : e.action === "unstake_request" ? "Unstake requested" : "Claimed";
  return `${label} ${formatWork(e.amount)}`;
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {icon} {label}
      </div>
      <div className="mt-2 font-display font-black text-lg">{value}</div>
    </div>
  );
}

function ActionCard({
  title, hint, value, onChange, max, cta, disabled, onSubmit,
}: {
  title: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  max: number;
  cta: string;
  disabled: boolean;
  onSubmit: () => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="font-bold">{title}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      <div className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <input
            type="number"
            min={0}
            value={value}
            onChange={(ev) => onChange(ev.target.value)}
            placeholder="0.00"
            className="w-full rounded-md border border-border bg-background px-3 py-2 pr-14 text-sm"
          />
          <button
            type="button"
            onClick={() => onChange(String(max))}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-[10px] font-bold uppercase text-primary hover:bg-muted"
          >
            Max
          </button>
        </div>
        <button
          onClick={onSubmit}
          disabled={disabled || !value}
          className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold disabled:opacity-40"
        >
          {cta}
        </button>
      </div>
      <div className="mt-2 text-xs text-muted-foreground">Available: {formatWork(max)}</div>
    </div>
  );
}
