import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAccount, useBalance, useSendTransaction, useSwitchChain } from "wagmi";
import { parseEther } from "viem";
import { toast } from "sonner";
import { ArrowDownUp, Info, Timer } from "lucide-react";
import { L2, isBridgeConfigured } from "@/lib/l2-chain";
import { UserConnectButton } from "@/components/wallet-error-modal";

export const Route = createFileRoute("/chain/bridge")({
  head: () => ({
    meta: [
      { title: "WorkChain Bridge — Deposit & Withdraw WORK" },
      { name: "description", content: "Move assets between the settlement layer and WorkChain. Deposits finalise in minutes; withdrawals follow the 7-day OP Stack challenge window." },
      { property: "og:title", content: "WorkChain Bridge — Deposit & Withdraw WORK" },
      { property: "og:description", content: "Deposit to the WorkChain L2 and withdraw back to L1 through the canonical bridge." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://workchain.website/chain/bridge" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/chain/bridge" }],
  }),
  component: BridgePage,
});

function BridgePage() {
  const { address, isConnected, chainId } = useAccount();
  const { switchChain } = useSwitchChain();
  const { sendTransactionAsync, isPending } = useSendTransaction();
  const [direction, setDirection] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("");

  const from = direction === "deposit" ? L2.l1 : { name: L2.name, chainId: L2.chainId };
  const to = direction === "deposit" ? { name: L2.name, chainId: L2.chainId } : L2.l1;

  const { data: balance } = useBalance({ address, chainId: from.chainId });

  const submit = async () => {
    if (!isConnected || !address) return;
    if (!isBridgeConfigured) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) { toast.error("Enter a valid amount."); return; }
    try {
      if (chainId !== from.chainId) await switchChain({ chainId: from.chainId });
      const hash = await sendTransactionAsync({
        to: L2.bridgeAddress as `0x${string}`,
        value: parseEther(amount),
        chainId: from.chainId,
      });
      toast.success(`Bridge transaction submitted: ${hash.slice(0, 10)}…`);
      setAmount("");
    } catch (e: any) {
      toast.error(e?.shortMessage ?? e?.message ?? "Bridge transaction failed.");
    }
  };

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold">{direction === "deposit" ? "Deposit to WorkChain" : "Withdraw to " + L2.l1.name}</h2>
          <button
            onClick={() => setDirection((d) => (d === "deposit" ? "withdraw" : "deposit"))}
            className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
          >
            <ArrowDownUp className="h-3.5 w-3.5" /> Switch direction
          </button>
        </div>

        <div className="mt-5 grid gap-3">
          <Leg label="From" network={from.name} chainId={from.chainId} />
          <Leg label="To" network={to.name} chainId={to.chainId} />
        </div>

        <div className="mt-5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Amount</label>
          <div className="mt-1.5 relative">
            <input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              className="w-full rounded-md border border-border bg-background px-3 py-2.5 pr-20 text-sm"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
              {balance?.symbol ?? L2.currency.symbol}
            </span>
          </div>
          {balance && (
            <div className="mt-1.5 text-xs text-muted-foreground">
              Balance on {from.name}: {Number(balance.formatted).toFixed(4)} {balance.symbol}
            </div>
          )}
        </div>

        {direction === "withdraw" && (
          <div className="mt-4 flex gap-2 rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            <Timer className="h-4 w-4 shrink-0" />
            <span>
              Withdrawals prove on {L2.l1.name} after the {L2.withdrawalDelayDays}-day challenge window, then need a final
              claim transaction. Deposits are available on {L2.name} within minutes.
            </span>
          </div>
        )}

        <div className="mt-5">
          {!isConnected ? (
            <UserConnectButton />
          ) : (
            <button
              onClick={submit}
              disabled={!isBridgeConfigured || isPending || !amount}
              className="w-full rounded-md bg-foreground text-background px-4 py-3 text-sm font-bold disabled:opacity-40"
            >
              {isPending ? "Confirming…" : direction === "deposit" ? "Deposit" : "Initiate withdrawal"}
            </button>
          )}
          {!isBridgeConfigured && (
            <p className="mt-3 flex gap-2 text-xs text-muted-foreground">
              <Info className="h-4 w-4 shrink-0" />
              The canonical bridge contract is not deployed yet. Set{" "}
              <code className="font-mono">VITE_WORKCHAIN_BRIDGE_ADDRESS</code> once the devnet L1 contracts are live and this
              form starts submitting real deposits.
            </p>
          )}
        </div>
      </div>

      <aside className="rounded-2xl border border-border bg-card p-5 h-max">
        <h3 className="font-bold text-sm">How the canonical bridge works</h3>
        <ol className="mt-3 space-y-3 text-xs text-muted-foreground">
          <li><span className="font-bold text-foreground">1. Deposit</span> — funds lock in the L1 bridge; the sequencer mints the equivalent on {L2.name}.</li>
          <li><span className="font-bold text-foreground">2. Use</span> — pay gas, escrow, and staking in {L2.currency.symbol} on the L2.</li>
          <li><span className="font-bold text-foreground">3. Initiate withdrawal</span> — burn on L2 and emit a withdrawal message.</li>
          <li><span className="font-bold text-foreground">4. Prove & finalise</span> — after the {L2.withdrawalDelayDays}-day fault-proof window, claim on {L2.l1.name}.</li>
        </ol>
      </aside>
    </div>
  );
}

function Leg({ label, network, chainId }: { label: string; network: string; chainId: number }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold">
        {network} <span className="text-muted-foreground font-mono text-xs">#{chainId}</span>
      </span>
    </div>
  );
}
