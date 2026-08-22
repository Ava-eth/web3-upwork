import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Boxes } from "lucide-react";
import {
  L2, getChainStatus, getLatestBlocks, explorerSearch, relativeTime, truncateHash,
  type SearchResult,
} from "@/lib/l2-chain";
import { ChainStatusPill } from "@/components/chain-status-pill";

export const Route = createFileRoute("/chain/explorer")({
  head: () => ({
    meta: [
      { title: "WorkChain Explorer — Blocks, Transactions & Addresses" },
      { name: "description", content: "Browse live WorkChain L2 blocks, look up transactions by hash, and inspect address balances and nonces on the devnet." },
      { property: "og:title", content: "WorkChain Explorer — Blocks, Transactions & Addresses" },
      { property: "og:description", content: "Live block feed and search across the WorkChain OP Stack devnet." },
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

  const { data: status, isLoading: statusLoading } = useQuery({
    queryKey: ["chain-status"],
    queryFn: getChainStatus,
    refetchInterval: 10_000,
  });

  const { data: blocks, error: blocksError, isLoading } = useQuery({
    queryKey: ["l2-blocks", status?.blockNumber?.toString()],
    queryFn: () => getLatestBlocks(12),
    enabled: !!status?.online,
    refetchInterval: 12_000,
  });

  const { data: result, isFetching: searching, error: searchError } = useQuery<SearchResult>({
    queryKey: ["l2-search", submitted],
    queryFn: () => explorerSearch(submitted),
    enabled: !!submitted,
    retry: false,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <ChainStatusPill status={status} loading={statusLoading} />
        <span className="text-xs text-muted-foreground">Head: {status?.blockNumber !== undefined ? `#${status.blockNumber}` : "—"}</span>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); setSubmitted(query.trim()); }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by block number, tx hash, or address"
            className="w-full rounded-md border border-border bg-background pl-9 pr-3 py-2.5 text-sm font-mono"
          />
        </div>
        <button className="rounded-md bg-foreground text-background px-5 py-2.5 text-sm font-bold">Search</button>
      </form>

      {submitted && (
        <div className="rounded-2xl border border-border bg-card p-5">
          {searching && <div className="text-sm text-muted-foreground">Searching…</div>}
          {searchError && <div className="text-sm text-destructive">Not found on {L2.name}.</div>}
          {result?.kind === "none" && !searching && (
            <div className="text-sm text-muted-foreground">Enter a block number, 66-char tx hash, or 42-char address.</div>
          )}
          {result?.kind === "block" && (
            <Detail
              title={`Block #${result.block.number}`}
              rows={[
                ["Hash", truncateHash(result.block.hash, 10)],
                ["Time", relativeTime(result.block.timestamp)],
                ["Transactions", String(result.block.txCount)],
                ["Gas used", `${result.block.gasUsed} / ${result.block.gasLimit}`],
                ["Proposer", truncateHash(result.block.miner, 8)],
              ]}
            />
          )}
          {result?.kind === "tx" && (
            <Detail
              title="Transaction"
              rows={[
                ["Hash", truncateHash(result.hash, 10)],
                ["Status", result.status ?? "pending"],
                ["Block", result.blockNumber ? `#${result.blockNumber}` : "pending"],
                ["From", truncateHash(result.from, 8)],
                ["To", result.to ? truncateHash(result.to, 8) : "contract creation"],
                ["Value", `${result.valueEth} ${L2.currency.symbol}`],
              ]}
            />
          )}
          {result?.kind === "address" && (
            <Detail
              title="Address"
              rows={[
                ["Address", result.address],
                ["Balance", `${result.balanceEth} ${L2.currency.symbol}`],
                ["Nonce", String(result.txCount)],
              ]}
            />
          )}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border px-5 py-4">
          <Boxes className="h-4 w-4" />
          <h2 className="font-bold">Latest blocks</h2>
        </div>
        {!status?.online ? (
          <p className="px-5 py-6 text-sm text-muted-foreground">
            Connect a devnet RPC to stream blocks. {status?.error ? `Current error: ${status.error}.` : ""}
          </p>
        ) : isLoading ? (
          <div className="p-5 space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="h-10 rounded bg-muted animate-pulse" />)}</div>
        ) : blocksError ? (
          <p className="px-5 py-6 text-sm text-destructive">Could not load blocks from the RPC.</p>
        ) : (
          <ul className="divide-y divide-border">
            {(blocks ?? []).map((b) => (
              <li key={b.hash || b.number.toString()} className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 text-sm">
                <span className="font-bold">#{b.number.toString()}</span>
                <span className="text-muted-foreground">{b.txCount} txs</span>
                <span className="font-mono text-xs text-muted-foreground truncate">{truncateHash(b.hash)}</span>
                <span className="text-xs text-muted-foreground sm:text-right">{relativeTime(b.timestamp)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Detail({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <div>
      <h3 className="font-bold">{title}</h3>
      <dl className="mt-3 divide-y divide-border">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 py-2">
            <dt className="text-sm text-muted-foreground">{k}</dt>
            <dd className="font-mono text-sm truncate">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
