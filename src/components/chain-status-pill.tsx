import type { ChainStatus } from "@/lib/l2-chain";

export function ChainStatusPill({ status, loading }: { status?: ChainStatus; loading?: boolean }) {
  const state = loading ? "checking" : status?.online ? "online" : "offline";
  const color =
    state === "online" ? "bg-emerald-500" : state === "offline" ? "bg-destructive" : "bg-muted-foreground";
  const label =
    state === "online" ? "Sequencer online" : state === "offline" ? "RPC unreachable" : "Checking RPC…";
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold">
      <span className={`h-2 w-2 rounded-full ${color} ${state === "online" ? "animate-pulse" : ""}`} />
      {label}
    </span>
  );
}
