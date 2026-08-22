import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useAccount } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Wallet, Copy, Check, ArrowDownToLine, Coins, Download, Info } from "lucide-react";
import { fetchWallet, depositToWallet, buyWork, importWallet } from "@/lib/wallet.functions";
import { DEPOSIT_ASSETS, WALLET_GAS_WORK, WALLET_TX_LABELS, quoteWork } from "@/lib/wallet-config";
import { WORK_PRICE_USD } from "@/lib/settlement";

export const Route = createFileRoute("/dashboard/wallet")({
  head: () => ({
    meta: [
      { title: "In-app wallet — WORK CHAIN" },
      { name: "description", content: "Your custodial WORK CHAIN wallet: deposit settlement assets, buy WORK and pay application bonds." },
      { property: "og:title", content: "In-app wallet — WORK CHAIN" },
      { property: "og:description", content: "Deposit settlement assets, buy WORK and pay application bonds from one custodial account." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: WalletPage,
});

function WalletPage() {
  const { address, isConnected } = useAccount();
  const qc = useQueryClient();
  const load = useServerFn(fetchWallet);
  const deposit = useServerFn(depositToWallet);
  const buy = useServerFn(buyWork);
  const link = useServerFn(importWallet);

  const { data, isLoading } = useQuery({
    queryKey: ["custodial-wallet", address],
    queryFn: () => load({ data: { wallet: address! } }),
    enabled: !!address,
  });

  const [assetKey, setAssetKey] = useState(`${DEPOSIT_ASSETS[0]?.chainId}:${DEPOSIT_ASSETS[0]?.symbol}`);
  const asset = useMemo(
    () => DEPOSIT_ASSETS.find((a) => `${a.chainId}:${a.symbol}` === assetKey) ?? DEPOSIT_ASSETS[0]!,
    [assetKey],
  );

  const [txHash, setTxHash] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [buyAmount, setBuyAmount] = useState("");
  const [importAddress, setImportAddress] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["custodial-wallet", address] });

  const depositMut = useMutation({
    mutationFn: (v: { amount: number; txHash: string }) =>
      deposit({
        data: { wallet: address!, chainId: asset.chainId, tokenSymbol: asset.symbol, amount: v.amount, txHash: v.txHash },
      }),
    onSuccess: () => { setTxHash(""); setDepositAmount(""); setError(null); refresh(); },
    onError: (e: Error) => setError(e.message),
  });

  const buyMut = useMutation({
    mutationFn: (amount: number) =>
      buy({ data: { wallet: address!, chainId: asset.chainId, tokenSymbol: asset.symbol, amount } }),
    onSuccess: () => { setBuyAmount(""); setError(null); refresh(); },
    onError: (e: Error) => setError(e.message),
  });

  const importMut = useMutation({
    mutationFn: (imported: string) => link({ data: { wallet: address!, imported } }),
    onSuccess: () => { setImportAddress(""); setError(null); refresh(); },
    onError: (e: Error) => setError(e.message),
  });

  if (!isConnected || !address) {
    return <p className="text-sm text-muted-foreground">Connect your wallet to open your in-app account.</p>;
  }

  const assetBalance =
    data?.balances.find((b) => b.chain_id === asset.chainId && b.token_symbol === asset.symbol)?.amount ?? 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight flex items-center gap-2">
          <Wallet className="h-6 w-6" /> In-app wallet
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A custodial WORK CHAIN account. Deposit settlement assets, buy WORK instantly and pay only gas plus
          application bonds.
        </p>
      </header>

      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">{error}</div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">WORK balance</div>
          <div className="mt-1 font-display text-3xl font-black">{(data?.workBalance ?? 0).toFixed(2)}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            ≈ ${((data?.workBalance ?? 0) * WORK_PRICE_USD).toFixed(2)} · {(data?.workStaked ?? 0).toFixed(0)} staked
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Application bond</div>
          <div className="mt-1 font-display text-3xl font-black">
            {(data?.applyCost.total ?? 0).toFixed(2)} <span className="text-base font-bold">WORK</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {data?.applyCost.label} — {data?.applyCost.note}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Deposit address</div>
          <div className="mt-1 break-all font-mono text-xs">{data?.depositAddress ?? "…"}</div>
          <button
            onClick={() => {
              if (!data?.depositAddress) return;
              navigator.clipboard.writeText(data.depositAddress);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted transition"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy address"}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Settlement asset</label>
        <select
          value={assetKey}
          onChange={(e) => setAssetKey(e.target.value)}
          className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        >
          {DEPOSIT_ASSETS.map((a) => (
            <option key={`${a.chainId}:${a.symbol}`} value={`${a.chainId}:${a.symbol}`}>
              {a.symbol} on {a.chainName}
            </option>
          ))}
        </select>
        <div className="mt-2 text-xs text-muted-foreground">
          In-app balance: <span className="font-semibold text-foreground">{assetBalance.toFixed(2)} {asset.symbol}</span>
        </div>

        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              depositMut.mutate({ amount: Number(depositAmount), txHash: txHash.trim() });
            }}
            className="rounded-xl border border-border p-4"
          >
            <div className="flex items-center gap-2 text-sm font-bold"><ArrowDownToLine className="h-4 w-4" /> Record deposit</div>
            <p className="mt-1 text-xs text-muted-foreground">
              Send {asset.symbol} on {asset.chainName} to your deposit address, then confirm the transaction hash.
            </p>
            <input
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              placeholder={`Amount in ${asset.symbol}`}
              className="mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              placeholder="0x transaction hash"
              className="mt-2 w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs"
            />
            <button
              disabled={depositMut.isPending}
              className="mt-3 w-full rounded-md bg-foreground px-4 py-2 text-sm font-bold text-background hover:opacity-90 transition disabled:opacity-50"
            >
              {depositMut.isPending ? "Crediting…" : "Credit deposit"}
            </button>
          </form>

          <form
            onSubmit={(e) => { e.preventDefault(); buyMut.mutate(Number(buyAmount)); }}
            className="rounded-xl border border-border p-4"
          >
            <div className="flex items-center gap-2 text-sm font-bold"><Coins className="h-4 w-4" /> Buy WORK</div>
            <p className="mt-1 text-xs text-muted-foreground">
              1 WORK = ${WORK_PRICE_USD.toFixed(2)}. Gas of {WALLET_GAS_WORK} WORK applies per purchase.
            </p>
            <input
              value={buyAmount}
              onChange={(e) => setBuyAmount(e.target.value)}
              placeholder={`Spend ${asset.symbol}`}
              className="mt-3 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="mt-2 text-xs text-muted-foreground">
              You receive ≈{" "}
              <span className="font-semibold text-foreground">
                {Math.max(quoteWork(Number(buyAmount) || 0) - WALLET_GAS_WORK, 0).toFixed(2)} WORK
              </span>
            </div>
            <button
              disabled={buyMut.isPending}
              className="mt-3 w-full rounded-md bg-foreground px-4 py-2 text-sm font-bold text-background hover:opacity-90 transition disabled:opacity-50"
            >
              {buyMut.isPending ? "Buying…" : "Buy WORK"}
            </button>
          </form>
        </div>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); importMut.mutate(importAddress.trim()); }}
        className="rounded-2xl border border-border bg-card p-5"
      >
        <div className="flex items-center gap-2 text-sm font-bold"><Download className="h-4 w-4" /> Use an existing wallet</div>
        <p className="mt-1 text-xs text-muted-foreground">
          Prefer your own keys? Point deposits at an address you already control. Balances and bonds still settle
          through your WORK CHAIN account.
        </p>
        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          <input
            value={importAddress}
            onChange={(e) => setImportAddress(e.target.value)}
            placeholder="0x your wallet address"
            className="flex-1 rounded-md border border-border bg-background px-3 py-2 font-mono text-xs"
          />
          <button
            disabled={importMut.isPending}
            className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted transition disabled:opacity-50"
          >
            {importMut.isPending ? "Linking…" : "Link wallet"}
          </button>
        </div>
        {data?.imported && (
          <div className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="h-3.5 w-3.5 mt-0.5" /> This account currently uses an imported address.
          </div>
        )}
      </form>

      <div className="rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-5 py-3 text-sm font-bold">Activity</div>
        {isLoading ? (
          <div className="px-5 py-6 text-sm text-muted-foreground">Loading…</div>
        ) : (data?.transactions.length ?? 0) === 0 ? (
          <div className="px-5 py-6 text-sm text-muted-foreground">No wallet activity yet.</div>
        ) : (
          <ul className="divide-y divide-border">
            {data!.transactions.map((tx: any) => (
              <li key={tx.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold">{WALLET_TX_LABELS[tx.kind] ?? tx.kind}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {tx.note} · {new Date(tx.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="shrink-0 text-right font-mono text-xs">
                  {Number(tx.amount) !== 0 && <div>{Number(tx.amount).toFixed(2)} {tx.token_symbol}</div>}
                  {Number(tx.work_delta) !== 0 && (
                    <div className={Number(tx.work_delta) < 0 ? "text-muted-foreground" : ""}>
                      {Number(tx.work_delta) > 0 ? "+" : ""}{Number(tx.work_delta).toFixed(2)} WORK
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
