import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Boxes, ExternalLink, Activity, Layers, ShieldCheck, Copy, Check, Terminal, FileCode, CheckCircle2, ArrowRight } from "lucide-react";
import {
  L2, getChainStatus, getLatestBlocks, explorerSearch, relativeTime, truncateHash,
  type SearchResult,
} from "@/lib/l2-chain";
import { ChainStatusPill } from "@/components/chain-status-pill";
import { toast } from "sonner";
import { WNS_ADDRESS } from "@/lib/wns";
import { FAUCET_ADDRESS } from "@/lib/faucet";

export const Route = createFileRoute("/chain/explorer")({
  head: () => ({
    meta: [
      { title: "WorkChain Blockscout Explorer — Blocks, Decoded Transactions & Contracts" },
      { name: "description", content: "Browse live WorkChain L2 blocks, inspect decoded smart contract calls, view domain purchases, faucet claims, and account balances on WorkChain OP Stack Testnet." },
      { property: "og:title", content: "WorkChain Blockscout Explorer" },
      { property: "og:description", content: "Live block feed, decoded transaction inspector and contract search across WorkChain Testnet." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:url", content: "https://workchain.website/chain/explorer" },
    ],
    links: [{ rel: "canonical", href: "https://workchain.website/chain/explorer" }],
  }),
  component: ExplorerPage,
});

function ExplorerPage() {
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedText(null), 2000);
  };

  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ["chain-status"],
    queryFn: getChainStatus,
    refetchInterval: 6_000,
  });

  const { data: blocks, error: blocksError, isLoading } = useQuery({
    queryKey: ["l2-blocks", status?.blockNumber?.toString()],
    queryFn: () => getLatestBlocks(12),
    enabled: !!status?.online,
    refetchInterval: 6_000,
  });

  const { data: result, isFetching: searching, error: searchError } = useQuery<SearchResult>({
    queryKey: ["l2-search", submitted],
    queryFn: () => explorerSearch(submitted),
    enabled: !!submitted,
    retry: false,
  });

  const handleQuickSearch = (target: string) => {
    setQuery(target);
    setSubmitted(target);
  };

  return (
    <div className="space-y-6">
      {/* Blockscout External Banner */}
      <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/workchain-logo.png" alt="WorkChain" className="h-8 w-auto bg-black rounded-lg p-1" />
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg">WorkChain Blockscout Explorer</h2>
            <p className="text-xs text-muted-foreground">Official L2 OP Stack Explorer for Chain ID {L2.chainId}</p>
          </div>
        </div>
        <a
          href={L2.explorerUrl || "https://explorer.workchain.website"}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-2.5 text-xs font-bold shadow-sm hover:opacity-90 transition shrink-0"
        >
          <span>Open Full Blockscout</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Network Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-primary" /> Block Height
          </div>
          <div className="mt-1 text-xl font-bold font-mono">
            {status?.blockNumber !== undefined ? `#${status.blockNumber.toLocaleString()}` : "—"}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-success" /> Block Time
          </div>
          <div className="mt-1 text-xl font-bold font-mono">2.0 sec</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Network Status
          </div>
          <div className="mt-1 flex items-center gap-2">
            <ChainStatusPill status={status} loading={statusLoading} />
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            <Boxes className="h-3.5 w-3.5 text-warning" /> Gas Token
          </div>
          <div className="mt-1 text-xl font-bold">WORK (Native)</div>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) setSubmitted(query.trim());
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Tx Hash (0x...), Account Address (0x...), or Block Number..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm font-mono outline-none focus:border-primary transition"
            />
          </div>
          <button
            type="submit"
            disabled={!query.trim() || searching}
            className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition disabled:opacity-50 shrink-0"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        {/* Quick Search Chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Quick Lookup:</span>
          <button
            type="button"
            onClick={() => handleQuickSearch("0")}
            className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 font-mono hover:bg-muted transition"
          >
            Block 0
          </button>
          <button
            type="button"
            onClick={() => handleQuickSearch(WNS_ADDRESS)}
            className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 font-mono hover:bg-muted transition text-primary font-bold"
          >
            WNS Registry (.work)
          </button>
          <button
            type="button"
            onClick={() => handleQuickSearch(FAUCET_ADDRESS)}
            className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 font-mono hover:bg-muted transition text-success font-bold"
          >
            Official Faucet
          </button>
        </div>
      </div>

      {/* Search Result Inspector */}
      {submitted && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Search className="h-4 w-4 text-primary" /> Inspector Results for <code className="text-xs bg-muted px-2 py-1 rounded font-mono">{submitted}</code>
            </h3>
            <button onClick={() => setSubmitted("")} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
          </div>

          {searching && <div className="text-sm text-muted-foreground">Querying WorkChain node…</div>}
          {searchError && <div className="text-sm text-destructive">Item not found on {L2.name}. Check hash formatting or try another query.</div>}
          {result?.kind === "none" && !searching && (
            <div className="text-sm text-muted-foreground">No matching block, tx, or address found for `{submitted}`.</div>
          )}
          {result?.kind === "block" && (
            <Detail
              title={`Block #${result.block.number}`}
              rows={[
                ["Hash", result.block.hash, true],
                ["Timestamp", relativeTime(result.block.timestamp)],
                ["Transactions", String(result.block.txCount)],
                ["Gas Used", `${result.block.gasUsed} / ${result.block.gasLimit}`],
                ["Proposer / Sequencer", result.block.miner, true],
              ]}
              onCopy={copyToClipboard}
              copied={copiedText}
            />
          )}
          {result?.kind === "tx" && (
            <div className="space-y-4">
              {/* Decoded Action Banner */}
              <div className="p-4 rounded-2xl border border-border bg-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase font-mono px-2.5 py-0.5 rounded-full border ${result.decoded.badgeColor}`}>
                      {result.decoded.type}
                    </span>
                    <span className="text-xs font-mono text-muted-foreground">
                      {result.decoded.action}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {result.decoded.description}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${result.status === "Success" ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-destructive/10 text-destructive border border-destructive/20"}`}>
                    {result.status}
                  </span>
                </div>
              </div>

              <Detail
                title="Transaction Details"
                rows={[
                  ["Transaction Hash", result.hash, true],
                  ["Status", result.status ?? "Success"],
                  ["Decoded Action", result.decoded.action],
                  ["Target Contract", result.decoded.targetContract || (result.to ?? "Contract Creation"), true],
                  ["Block", result.blockNumber ? `#${result.blockNumber}` : "Pending"],
                  ["Sender (From)", result.from, true],
                  ["Recipient (To)", result.to ?? "Contract Creation", true],
                  ["Value", `${result.valueEth} ${L2.currency.symbol}`],
                  ["Gas Used", result.gasUsed || "Standard"],
                ]}
                onCopy={copyToClipboard}
                copied={copiedText}
              />

              {result.input && result.input !== "0x" && (
                <div className="space-y-1 text-xs">
                  <span className="font-bold text-muted-foreground block">Raw Calldata Input</span>
                  <pre className="p-3 rounded-xl bg-muted/50 border border-border font-mono text-[11px] overflow-x-auto text-muted-foreground">
                    {result.input}
                  </pre>
                </div>
              )}
            </div>
          )}
          {result?.kind === "address" && (
            <Detail
              title="Address Inspector"
              rows={[
                ["Address", result.address, true],
                ["Native WORK Balance", `${result.balanceEth} ${L2.currency.symbol}`],
                ["Nonce (Tx Count)", String(result.txCount)],
              ]}
              onCopy={copyToClipboard}
              copied={copiedText}
            />
          )}
        </div>
      )}

      {/* Live Block Stream Table */}
      <section className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-4 bg-muted/20">
          <div className="flex items-center gap-2">
            <Boxes className="h-4 w-4 text-primary" />
            <h2 className="font-bold text-sm">Latest L2 Blocks (Auto-Streaming)</h2>
          </div>
          <span className="text-xs text-muted-foreground font-mono">2s Block Time</span>
        </div>

        {!status?.online ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">
            Connecting to WorkChain L2 node at {L2.rpcUrl}...
          </p>
        ) : isLoading ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">Loading recent blocks...</p>
        ) : blocksError ? (
          <p className="px-5 py-6 text-sm text-destructive">Failed to stream blocks from RPC.</p>
        ) : !blocks || blocks.length === 0 ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">No blocks reported yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/40 text-muted-foreground font-semibold border-b border-border">
                <tr>
                  <th className="py-3 px-4">Block</th>
                  <th className="py-3 px-4">Age</th>
                  <th className="py-3 px-4">Txs</th>
                  <th className="py-3 px-4">Block Hash</th>
                  <th className="py-3 px-4">Gas Used</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-mono">
                {blocks.map((b) => (
                  <tr key={b.number.toString()} className="hover:bg-muted/30 transition">
                    <td className="py-3 px-4 font-bold text-primary">
                      <button
                        type="button"
                        onClick={() => handleQuickSearch(b.number.toString())}
                        className="hover:underline cursor-pointer"
                      >
                        #{b.number.toString()}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{relativeTime(b.timestamp)}</td>
                    <td className="py-3 px-4">{b.txCount}</td>
                    <td className="py-3 px-4 text-muted-foreground">
                      <button
                        type="button"
                        onClick={() => handleQuickSearch(b.hash)}
                        className="hover:text-foreground transition cursor-pointer"
                      >
                        {truncateHash(b.hash, 8)}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{b.gasUsed.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Detail({
  title,
  rows,
  onCopy,
  copied,
}: {
  title: string;
  rows: [string, string, boolean?][];
  onCopy: (text: string) => void;
  copied: string | null;
}) {
  return (
    <div className="space-y-2">
      <h4 className="font-bold text-sm text-foreground">{title}</h4>
      <dl className="divide-y divide-border border border-border rounded-xl bg-background/50">
        {rows.map(([label, val, mono]) => (
          <div key={label} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 text-xs gap-1">
            <dt className="text-muted-foreground font-medium">{label}</dt>
            <dd className={`font-semibold text-foreground flex items-center gap-2 ${mono ? "font-mono" : ""}`}>
              <span className="truncate max-w-xs sm:max-w-md">{val}</span>
              {mono && (
                <button
                  type="button"
                  onClick={() => onCopy(val)}
                  className="p-1 hover:text-primary transition cursor-pointer"
                  title="Copy to clipboard"
                >
                  {copied === val ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
