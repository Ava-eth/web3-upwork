import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Plus, Server, Fuel, Timer, Activity, FileText, AlertTriangle, CheckCircle2 } from "lucide-react";
import { L2, getChainStatus, addChainToWallet, isUsingDefaultRpc } from "@/lib/l2-chain";
import { ChainStatusPill } from "@/components/chain-status-pill";
import { EXECUTION_PARAMS, STACK_PARAMS, type ChainParam } from "@/lib/chain-parameters";

export const Route = createFileRoute("/chain/")({
  head: () => ({
    meta: [
      { title: "WorkChain Network — RPC, Chain ID & Add to Wallet | WorkChain" },
      { name: "description", content: "Connect to the WorkChain OP Stack devnet: chain ID 1114, RPC endpoint, block explorer, WORK native gas token, and 1-click add to wallet." },
      { name: "keywords", content: "WorkChain RPC, Chain ID 1114, add WorkChain to MetaMask, OP Stack rollup, block explorer, WORK gas" },
      { property: "og:title", content: "WorkChain Network — RPC, Chain ID & Add to Wallet | WorkChain" },
      { property: "og:description", content: "Live network status, block time, gas price and network parameters for the WorkChain L2." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://workchain.website/chain" },
      { property: "og:image", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:secure_url", content: "https://workchain.website/workchain-social-card.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "WorkChain — the chain for human contribution" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@wrkchain" },
      { name: "twitter:title", content: "WorkChain Network — RPC, Chain ID & Add to Wallet | WorkChain" },
      { name: "twitter:description", content: "Live network status, block time, gas price and network parameters for the WorkChain L2." },
      { name: "twitter:image", content: "https://workchain.website/workchain-social-card.png" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/chain" }],
  }),
  component: ChainNetworkPage,
});

function ChainNetworkPage() {
  const { data: status, isLoading } = useQuery({
    queryKey: ["chain-status"],
    queryFn: getChainStatus,
    refetchInterval: 10_000,
  });

  const copy = (value: string) => {
    navigator.clipboard.writeText(value);
    toast.success("Copied");
  };

  const chainIdMatches = status?.chainId === undefined || status.chainId === L2.chainId;

  const params: { label: string; value: string }[] = [
    { label: "Network name", value: L2.name },
    { label: "Chain ID", value: String(L2.chainId) },
    { label: "RPC endpoint", value: L2.rpcUrl },
    { label: "WebSocket", value: L2.wsUrl || "—" },
    { label: "Explorer", value: L2.explorerUrl || "Not published yet" },
    {
      label: "Gas token",
      value: `${L2.currency.symbol} (${L2.currency.decimals} decimals) — native, no contract address`,
    },
    { label: "Settlement layer", value: `${L2.l1.name} · chain ${L2.l1.chainId}` },
    { label: "Stack", value: "OP Stack rollup" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <ChainStatusPill status={status} loading={isLoading} />
        {status?.latencyMs !== undefined && (
          <span className="text-xs text-muted-foreground">RPC latency {status.latencyMs} ms</span>
        )}
        <button
          onClick={() => addChainToWallet().then(() => toast.success(`${L2.name} added to your wallet.`)).catch((e) => toast.error(e.message))}
          className="ml-auto inline-flex items-center gap-2 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition"
        >
          <Plus className="h-4 w-4" /> Add {L2.name} to wallet
        </button>
      </div>

      {isUsingDefaultRpc && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            L2 not deployed yet
          </div>
          <p className="mt-1 text-muted-foreground">
            The app is still using placeholder RPC values. Follow{" "}
            <a href="/docs/L2-DEPLOYMENT.md" className="underline hover:text-foreground">docs/L2-DEPLOYMENT.md</a>{" "}
            to deploy the WorkChain OP Stack L2, then update{" "}
            <code className="font-mono">VITE_WORKCHAIN_RPC_URL</code>,{" "}
            <code className="font-mono">VITE_WORKCHAIN_CHAIN_ID</code>, and{" "}
            <code className="font-mono">VITE_WORKCHAIN_BRIDGE_ADDRESS</code> in <code className="font-mono">.env</code>.
          </p>
          <a
            href="/docs/L2-DEPLOYMENT.md"
            className="mt-3 inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
          >
            <FileText className="h-3.5 w-3.5" /> Open deployment guide
          </a>
        </div>
      )}

      {status?.online && chainIdMatches && (
        <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-4 w-4" />
            {L2.name} is live
          </div>
          <p className="mt-1 text-muted-foreground">
            Connected to <code className="font-mono">{L2.rpcUrl}</code>, chain {L2.chainId}, producing blocks with{" "}
            {L2.currency.symbol} as the native gas token. A public block explorer is not published yet.
          </p>
        </div>
      )}

      {status?.online && !chainIdMatches && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
          <div className="font-bold">Chain ID mismatch</div>
          <p className="mt-1 text-muted-foreground">
            The RPC reports chain {status?.chainId}, but the app is configured for {L2.chainId}. Update{" "}
            <code className="font-mono">VITE_WORKCHAIN_CHAIN_ID</code> in <code className="font-mono">.env</code>.
          </p>
        </div>
      )}

      {!status?.online && !isLoading && !isUsingDefaultRpc && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
          <div className="font-bold">RPC not responding</div>
          <p className="mt-1 text-muted-foreground">
            {status?.error ?? "No response"} — check that <code className="font-mono">VITE_WORKCHAIN_RPC_URL</code> points at a live L2 RPC and that CORS is enabled.
          </p>
        </div>
      )}


      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Metric icon={<Activity className="h-4 w-4" />} label="Latest block" value={status?.blockNumber !== undefined ? `#${status.blockNumber.toString()}` : "—"} />
        <Metric icon={<Timer className="h-4 w-4" />} label="Block time" value={status?.blockTimeSeconds !== undefined ? `${status.blockTimeSeconds}s` : "—"} />
        <Metric icon={<Fuel className="h-4 w-4" />} label="Gas price" value={status?.gasPriceGwei ? `${Number(status.gasPriceGwei).toFixed(4)} gwei` : "—"} />
        <Metric icon={<Server className="h-4 w-4" />} label="Chain ID" value={status?.chainId ? String(status.chainId) : String(L2.chainId)} />
      </div>

      <section className="rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-bold">Network parameters</h2>
          <p className="text-xs text-muted-foreground">Add these manually if your wallet does not support one-click network adds.</p>
        </div>
        <ul className="divide-y divide-border">
          {params.map((p) => (
            <li key={p.label} className="flex items-center justify-between gap-4 px-5 py-3">
              <span className="text-sm text-muted-foreground">{p.label}</span>
              <span className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-sm truncate">{p.value}</span>
                {p.value !== "—" && (
                  <button onClick={() => copy(p.value)} className="text-muted-foreground hover:text-foreground shrink-0">
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ParamTable
          title="Rollup architecture"
          subtitle="Fixed by the WorkChain protocol specification."
          params={STACK_PARAMS}
        />
        <ParamTable
          title="Consensus & execution"
          subtitle="Engineering defaults chosen for Workchain Testnet; tuned before mainnet."
          params={EXECUTION_PARAMS}
        />
      </div>
    </div>
  );
}

function ParamTable({ title, subtitle, params }: { title: string; subtitle: string; params: ChainParam[] }) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4">
        <h2 className="font-bold">{title}</h2>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <ul className="divide-y divide-border">
        {params.map((p) => (
          <li key={p.label} className="flex items-start justify-between gap-4 px-5 py-3">
            <span className="text-sm text-muted-foreground shrink-0">{p.label}</span>
            <span className="flex items-center gap-2 min-w-0 justify-end text-right">
              <span className="text-sm">{p.value}</span>
              <span
                className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                  p.source === "pdf" ? "border-foreground/30 bg-foreground/5" : "border-border text-muted-foreground"
                }`}
                title={p.source === "pdf" ? "Fixed by the protocol specification" : "Open engineering decision"}
              >
                {p.source === "pdf" ? "spec" : "tunable"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}


function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{icon}{label}</div>
      <div className="mt-2 font-display font-black text-lg truncate">{value}</div>
    </div>
  );
}
