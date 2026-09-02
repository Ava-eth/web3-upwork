import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAccount } from "wagmi";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Coins, Lock, Timer, Wallet, ShieldCheck, History, RefreshCw, Users, ExternalLink } from "lucide-react";
import { 
  WorkCoinIcon, EscrowVaultIcon, AnonymousGhostIcon, YieldStakingIcon, RealYieldDistributionIcon 
} from "@/components/icons/workchain-icons";
import {
  getStakePosition, stakeWork, requestUnstake, cancelUnstake, claimUnstaked,
  tierForStake, formatWork, timeUntil, STAKING_TIERS, UNBONDING_DAYS, MIN_STAKE,
  type StakeEvent, type StakePosition,
} from "@/lib/staking";
import { getStakerYieldInfo, claimStakerYield, type StakerYieldInfo } from "@/lib/distribution";

export const Route = createFileRoute("/dashboard/staking")({
  head: () => ({
    meta: [
      { title: "WORK Staking & Yield Pool — WORK CHAIN" },
      { name: "description", content: "Stake WORK to earn 70% application bond yield, unlock reputation tiers, or manage Anonymous Ghost 200k WORK security collateral." },
      { property: "og:title", content: "WORK Staking & Yield Pool — WORK CHAIN" },
      { property: "og:description", content: "Explore the dual-staking architecture of WorkChain: Abstract Yield Staking for all users and Anonymous Ghost Collateral." },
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
  const [claimingYield, setClaimingYield] = useState(false);

  const { data: position, isLoading } = useQuery({
    queryKey: ["stake-position", address],
    queryFn: () => getStakePosition(address!),
    enabled: !!address,
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
  });

  const { data: yieldInfo } = useQuery({
    queryKey: ["staker-yield-info", address],
    queryFn: () => getStakerYieldInfo(address),
    enabled: !!address,
    refetchInterval: 10_000,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["stake-position", address] });
    qc.invalidateQueries({ queryKey: ["staker-yield-info", address] });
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

  const handleClaimYield = async () => {
    if (!address) return;
    setClaimingYield(true);
    try {
      const res = await claimStakerYield(address);
      toast.success(`Successfully claimed ${res.claimedAmount.toFixed(2)} WORK from the Staker Yield Pool!`);
      refresh();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to claim yield");
    } finally {
      setClaimingYield(false);
    }
  };

  const defaultPosition: StakePosition = {
    balance: 0,
    staked: 0,
    unstaking: 0,
    claimable: 0,
    unbondingPositions: [],
    pending: [],
    events: [],
  };

  const pos = position || defaultPosition;

  if (isLoading && !pos) {
    return <div className="h-64 rounded-2xl border border-border bg-card animate-pulse" />;
  }

  const { current, next } = tierForStake(pos.staked);
  const progress = next ? Math.min(100, (pos.staked / next.threshold) * 100) : 100;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight">WORK Staking &amp; Yield Hub</h1>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-bold text-emerald-600">
              ● Dual Staking Architecture
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Earn real protocol yield, unlock Pro freelancer tiers, and manage decentralized security collateral.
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

      {/* Dual Staking Architecture Explainer Grid */}
      <div className="grid sm:grid-cols-2 gap-4">
        {/* Type 1: Abstract Staking & Yield */}
        <div className="rounded-3xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-600 font-bold text-sm">
              <YieldStakingIcon className="h-5 w-5" />
              <span>1. Abstract Yield &amp; Pro Staking</span>
            </div>
            <span className="text-[10px] font-bold font-mono uppercase px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600">
              For All Users
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Open to all freelancers and clients. Earn <strong>70% real yield</strong> from every application bond across WorkChain, unlock Pro reputation tiers, and boost proposal ranking with self-custody.
          </p>
        </div>

        {/* Type 2: Anonymous Ghost Staking */}
        <div className="rounded-3xl border border-primary/30 bg-primary/5 p-5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-primary font-bold text-sm">
              <AnonymousGhostIcon className="h-5 w-5" />
              <span>2. Anonymous Ghost Security Staking</span>
            </div>
            <span className="text-[10px] font-bold font-mono uppercase px-2 py-0.5 rounded bg-primary/10 text-primary">
              200,000 WORK
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Designed specifically for pseudonymous/no-KYC users. Deposited into <code className="font-mono text-[10px] text-foreground">AnonymousStakingVault</code> as collateral against fraud and malicious disputes (slashed upon fraud).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<Wallet className="h-4 w-4" />} label="Liquid WORK" value={formatWork(pos.balance)} />
        <StatCard icon={<Lock className="h-4 w-4" />} label="Staked in Yield Pool" value={formatWork(pos.staked)} />
        <StatCard icon={<Timer className="h-4 w-4" />} label="Unbonding" value={formatWork(pos.unstaking)} />
        <StatCard icon={<Coins className="h-4 w-4" />} label="Claimable Unbonded" value={formatWork(pos.claimable)} />
      </div>

      {/* DC Contract Staker Yield & Fee Share Pool */}
      <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 via-card to-background p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
              <RealYieldDistributionIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-lg text-foreground">Distribution Contract (DC) Staker Yield</h2>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-[10px] font-bold text-emerald-500 uppercase tracking-wider">
                  70% Real Yield Share
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Every job application bond on WorkChain routes 70% to the DC Contract, distributed continuously to all WORK stakers.
              </p>
            </div>
          </div>

          <button
            onClick={handleClaimYield}
            disabled={claimingYield || !yieldInfo || yieldInfo.claimableWork <= 0}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 text-white font-bold text-xs shadow hover:bg-emerald-600 transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            {claimingYield ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Coins className="h-3.5 w-3.5" />
            )}
            <span>
              {yieldInfo && yieldInfo.claimableWork > 0
                ? `Claim ${yieldInfo.claimableWork.toFixed(2)} WORK Yield`
                : "No Yield to Claim Yet"}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/60">
          <div className="p-3 rounded-xl bg-card border border-border space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Yield Pool</span>
            <div className="text-sm sm:text-base font-mono font-black text-foreground">
              {(yieldInfo?.totalDistributedWork ?? 0).toLocaleString(undefined, { maximumFractionDigits: 1 })} WORK
            </div>
            <p className="text-[10px] text-muted-foreground">From 70% application bonds</p>
          </div>

          <div className="p-3 rounded-xl bg-card border border-border space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Active Stakers</span>
            <div className="text-sm sm:text-base font-mono font-black text-foreground flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-primary" />
              <span>{yieldInfo?.activeStakersCount ?? 0}</span>
            </div>
            <p className="text-[10px] text-muted-foreground">Sharing the yield pool</p>
          </div>

          <div className="p-3 rounded-xl bg-card border border-border space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Your Staking Share</span>
            <div className="text-sm sm:text-base font-mono font-black text-primary">
              {(yieldInfo?.userSharePercent ?? 0).toFixed(2)}%
            </div>
            <p className="text-[10px] text-muted-foreground font-mono">{(yieldInfo?.userStake ?? 0).toLocaleString()} WORK</p>
          </div>

          <div className="p-3 rounded-xl bg-card border border-emerald-500/30 bg-emerald-500/5 space-y-1">
            <span className="text-[10px] uppercase font-bold text-emerald-600">Your Claimable Yield</span>
            <div className="text-sm sm:text-base font-mono font-black text-emerald-600">
              {(yieldInfo?.claimableWork ?? 0).toFixed(2)} WORK
            </div>
            <p className="text-[10px] text-muted-foreground font-mono">Total earned: {(yieldInfo?.totalEarnedWork ?? 0).toFixed(2)} WORK</p>
          </div>
        </div>
      </div>

      {/* Pro Staking Reputation Tiers */}
      <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span className="font-bold text-base">{current ? current.name : "No tier active"}</span>
          </div>
          <span className="text-xs text-muted-foreground">
            {next ? `${formatWork(next.threshold - pos.staked)} to ${next.name}` : "Top tier reached"}
          </span>
        </div>
        <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-4 grid sm:grid-cols-3 gap-3">
          {STAKING_TIERS.map((t) => {
            const unlocked = pos.staked >= t.threshold;
            return (
              <div key={t.key} className={`rounded-2xl border p-4 transition ${unlocked ? "border-primary bg-primary/5" : "border-border bg-card/60"}`}>
                <div className="text-sm font-bold text-foreground">{t.name}</div>
                <div className="text-xs text-primary font-mono font-bold mt-0.5">{t.threshold.toLocaleString()} WORK</div>
                <ul className="mt-3 space-y-1.5">
                  {t.benefits.map((b) => (
                    <li key={b} className="text-xs text-muted-foreground leading-relaxed">• {b}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stake & Unstake Actions */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <YieldStakingIcon className="h-4 w-4 text-primary" />
            <h2 className="font-bold text-base">Stake WORK into Yield Pool</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Stake liquid WORK from your in-app balance. Minimum {MIN_STAKE} WORK.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={MIN_STAKE}
              step="1"
              placeholder={`Min ${MIN_STAKE}`}
              value={stakeAmount}
              onChange={(e) => setStakeAmount(e.target.value)}
              className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
            />
            <button
              disabled={busy || !stakeAmount || Number(stakeAmount) < MIN_STAKE || Number(stakeAmount) > pos.balance}
              onClick={() => run(() => stakeWork(address!, Number(stakeAmount)), `Staked ${stakeAmount} WORK`)}
              className="rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50 transition"
            >
              {busy ? "Staking…" : "Stake"}
            </button>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Available: {formatWork(pos.balance)}</span>
            <button
              onClick={() => setStakeAmount(String(Math.floor(pos.balance)))}
              className="font-bold text-primary hover:underline"
            >
              Max
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-primary" />
            <h2 className="font-bold text-base">Unstake WORK</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Initiates a {UNBONDING_DAYS}-day unbonding period. Tokens do not count toward yield share during unbonding.
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              step="1"
              placeholder="Amount"
              value={unstakeAmount}
              onChange={(e) => setUnstakeAmount(e.target.value)}
              className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold outline-none focus:border-primary"
            />
            <button
              disabled={busy || !unstakeAmount || Number(unstakeAmount) <= 0 || Number(unstakeAmount) > pos.staked}
              onClick={() => run(() => requestUnstake(address!, Number(unstakeAmount)), `Unstake requested for ${unstakeAmount} WORK`)}
              className="rounded-xl border border-border bg-card px-5 py-2.5 text-xs font-bold hover:bg-muted disabled:opacity-50 transition"
            >
              {busy ? "Requesting…" : "Request"}
            </button>
          </div>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Staked: {formatWork(pos.staked)}</span>
            <button
              onClick={() => setUnstakeAmount(String(Math.floor(pos.staked)))}
              className="font-bold text-primary hover:underline"
            >
              Max
            </button>
          </div>
        </div>
      </div>

      {(pos.unbondingPositions || []).length > 0 && (
        <div className="rounded-3xl border border-border bg-card p-6 space-y-3 shadow-xs">
          <h2 className="font-bold text-sm">Unbonding positions ({(pos.unbondingPositions || []).length})</h2>
          <div className="divide-y divide-border">
            {(pos.unbondingPositions || []).map((p: any) => {
              const ready = Date.now() >= p.unlocksAt;
              return (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs flex-wrap">
                  <div>
                    <div className="font-bold">{formatWork(p.amount)}</div>
                    <div className="text-muted-foreground">{ready ? "Ready to claim" : timeUntil(p.unlocksAt)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!ready && (
                      <button
                        disabled={busy}
                        onClick={() => run(() => cancelUnstake(p.id, address!), "Unstake cancelled")}
                        className="px-3 py-1.5 rounded-lg border border-border hover:bg-muted font-semibold transition"
                      >
                        Cancel
                      </button>
                    )}
                    {ready && (
                      <button
                        disabled={busy}
                        onClick={() => run(() => claimUnstaked(address!), `Claimed ${formatWork(p.amount)}`)}
                        className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold hover:opacity-90 transition"
                      >
                        Claim
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pos.events.length > 0 && (
        <div className="rounded-3xl border border-border bg-card p-6 space-y-3 shadow-xs">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <h2 className="font-bold text-sm">Staking history</h2>
          </div>
          <div className="divide-y divide-border text-xs">
            {pos.events.slice(0, 10).map((ev: StakeEvent) => (
              <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-bold capitalize">{ev.action}</span>
                  <span className="text-muted-foreground ml-2">{formatWork(ev.amount)}</span>
                </div>
                <span className="text-muted-foreground text-[11px]">{new Date(ev.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="p-4 rounded-2xl border border-border bg-card space-y-1 shadow-xs">
      <div className="flex items-center gap-2 text-muted-foreground text-xs font-semibold">
        {icon}
        <span>{label}</span>
      </div>
      <div className="text-lg sm:text-xl font-mono font-black text-foreground">{value}</div>
    </div>
  );
}
