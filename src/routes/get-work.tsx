import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useAccount, useReadContracts, useSwitchChain, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Coins, Droplets, Loader2, ShieldCheck, Wallet } from "lucide-react";
import { toast } from "sonner";
import { ResponsiveLayout } from "@/components/responsive-layout";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { ERC20_TRANSFER_ABI } from "@/lib/premium";
import {
  SETTLEMENT_CHAINS,
  SETTLEMENT_TREASURY,
  WORK_PRICE_USD,
  SWAP_FEE_BPS,
  quoteWork,
  formatUnitsFixed,
} from "@/lib/settlement";
import { faucetClaim, faucetStatus } from "@/lib/faucet.functions";
import { creditSwap, getSwapHistory } from "@/lib/swap.functions";

export const Route = createFileRoute("/get-work")({
  head: () => ({
    meta: [
      { title: "Get WORK — Swap and claim the WorkChain token" },
      {
        name: "description",
        content:
          "Swap stablecoins from any WorkChain settlement network into WORK, or claim testnet WORK on Sepolia WorkChain — once per day, per wallet.",
      },
      { property: "og:title", content: "Get WORK — Swap and claim the WorkChain token" },
      {
        property: "og:description",
        content: "Convert stablecoins across Base, Ethereum, Polygon, Arbitrum and Optimism into WORK, or claim daily testnet WORK.",
      },
    ],
  }),
  component: GetWorkPage,
});

function GetWorkPage() {
  const [tab, setTab] = useState<"swap" | "faucet">("swap");

  return (
    <ResponsiveLayout>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-16">
        <header className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold shadow-sm">
            <Coins className="h-3.5 w-3.5" /> WORK settlement
          </div>
          <h1 className="mt-5 font-display font-black text-3xl sm:text-5xl tracking-tight">Get WORK</h1>
          <p className="mt-3 text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Bring value in from any settlement chain and receive WORK at the protocol rate, or pull testnet WORK from
            the Sepolia WorkChain faucet while you build.
          </p>
        </header>

        <div className="mt-8 flex justify-center">
          <div className="inline-flex rounded-2xl border border-border bg-card p-1 shadow-sm">
            <TabButton active={tab === "swap"} onClick={() => setTab("swap")} icon={<ArrowDown className="h-4 w-4" />} label="Swap" />
            <TabButton active={tab === "faucet"} onClick={() => setTab("faucet")} icon={<Droplets className="h-4 w-4" />} label="Testnet faucet" />
          </div>
        </div>

        <div className="mt-8">{tab === "swap" ? <SwapPanel /> : <FaucetPanel />}</div>
      </div>
    </ResponsiveLayout>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
        active ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function SwapPanel() {
  const { address, isConnected, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const queryClient = useQueryClient();

  const [selectedChainId, setSelectedChainId] = useState<number>(SETTLEMENT_CHAINS[0]!.id);
  const [tokenSymbol, setTokenSymbol] = useState<string>("USDC");
  const [amount, setAmount] = useState("");
  const [pendingHash, setPendingHash] = useState<`0x${string}` | undefined>();

  const chain = SETTLEMENT_CHAINS.find((c) => c.id === selectedChainId)!;
  const token = chain.tokens.find((t) => t.symbol === tokenSymbol) ?? chain.tokens[0]!;

  // Read the connected wallet's balance for every settlement token, on every chain.
  const balanceReads = useMemo(
    () =>
      SETTLEMENT_CHAINS.flatMap((c) =>
        c.tokens.map((t) => ({
          address: t.address,
          abi: ERC20_TRANSFER_ABI,
          functionName: "balanceOf" as const,
          args: [address ?? "0x0000000000000000000000000000000000000000"] as const,
          chainId: c.id,
        })),
      ),
    [address],
  );

  const { data: balances, isLoading: balancesLoading } = useReadContracts({
    contracts: balanceReads,
    query: { enabled: !!address, refetchInterval: 30_000 },
  });

  const flatTokens = useMemo(
    () => SETTLEMENT_CHAINS.flatMap((c) => c.tokens.map((t) => ({ chain: c, token: t }))),
    [],
  );

  const balanceOf = (cid: number, symbol: string): bigint | undefined => {
    const idx = flatTokens.findIndex((f) => f.chain.id === cid && f.token.symbol === symbol);
    const res = balances?.[idx];
    return res && res.status === "success" ? (res.result as bigint) : undefined;
  };

  const selectedBalance = balanceOf(chain.id, token.symbol);
  const selectedBalanceNum = selectedBalance ? Number(selectedBalance) / 10 ** token.decimals : 0;

  const amountNum = Number(amount || 0);
  const quote = quoteWork(Number.isFinite(amountNum) ? amountNum : 0);
  const insufficient = amountNum > selectedBalanceNum;

  const receipt = useWaitForTransactionReceipt({ hash: pendingHash, chainId: chain.id });

  const swap = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error("Connect your wallet");
      if (!(amountNum > 0)) throw new Error("Enter an amount");
      if (insufficient) throw new Error(`Not enough ${token.symbol} on ${chain.name}`);

      if (chainId !== chain.id) await switchChainAsync({ chainId: chain.id });

      const units = BigInt(Math.round(amountNum * 10 ** token.decimals));
      const hash = await writeContractAsync({
        address: token.address,
        abi: ERC20_TRANSFER_ABI,
        functionName: "transfer",
        args: [SETTLEMENT_TREASURY, units],
        chainId: chain.id,
      });
      setPendingHash(hash);

      await creditSwap({
        data: {
          wallet: address,
          chainId: chain.id,
          tokenSymbol: token.symbol,
          amountIn: amountNum,
          workOut: quote.work,
          txHash: hash,
        },
      });
      return hash;
    },
    onSuccess: () => {
      toast.success(`Swapped ${amountNum} ${token.symbol} for ${quote.work.toFixed(2)} WORK`);
      setAmount("");
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["swap-history"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: history = [] } = useQuery({
    queryKey: ["swap-history", address],
    queryFn: () => getSwapHistory({ data: { wallet: address! } }),
    enabled: !!address,
  });

  if (!isConnected) {
    return (
      <Card className="text-center">
        <Wallet className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-4 font-display font-bold text-xl">Connect a wallet to swap</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We read your balances across Base, Ethereum, Polygon, Arbitrum and Optimism.
        </p>
        <div className="mt-6 flex justify-center">
          <UserConnectButton />
        </div>
      </Card>
    );
  }

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">Swap to WORK</h2>
          <span className="text-xs text-muted-foreground">1 WORK = ${WORK_PRICE_USD.toFixed(2)}</span>
        </div>

        <div className="mt-5 grid sm:grid-cols-2 gap-3">
          <Field label="Settlement network">
            <select
              value={selectedChainId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedChainId(id);
                const c = SETTLEMENT_CHAINS.find((x) => x.id === id)!;
                if (!c.tokens.some((t) => t.symbol === tokenSymbol)) setTokenSymbol(c.tokens[0]!.symbol);
              }}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            >
              {SETTLEMENT_CHAINS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Token">
            <select
              value={token.symbol}
              onChange={(e) => setTokenSymbol(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            >
              {chain.tokens.map((t) => (
                <option key={t.symbol} value={t.symbol}>{t.symbol}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="mt-4 rounded-2xl border border-border bg-muted/30 p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>You pay</span>
            <button
              type="button"
              className="font-semibold hover:text-foreground transition"
              onClick={() => setAmount(String(selectedBalanceNum))}
            >
              Balance: {balancesLoading ? "…" : formatUnitsFixed(selectedBalance, token.decimals)} {token.symbol}
            </button>
          </div>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            inputMode="decimal"
            placeholder="0.00"
            className="mt-2 w-full bg-transparent text-3xl font-display font-black outline-none"
          />
        </div>

        <div className="my-3 flex justify-center">
          <div className="rounded-full border border-border bg-card p-2 shadow-sm">
            <ArrowDown className="h-4 w-4" />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="text-xs text-muted-foreground">You receive</div>
          <div className="mt-2 text-3xl font-display font-black">
            {quote.work.toFixed(2)} <span className="text-primary text-xl">WORK</span>
          </div>
        </div>

        <dl className="mt-4 space-y-1.5 text-xs text-muted-foreground">
          <Row label={`Protocol fee (${SWAP_FEE_BPS / 100}%)`} value={`$${quote.fee.toFixed(2)}`} />
          <Row label="Net settled" value={`$${quote.net.toFixed(2)}`} />
          <Row label="Rate" value={`1 ${token.symbol} = ${(1 / WORK_PRICE_USD).toFixed(2)} WORK`} />
        </dl>

        <button
          type="button"
          disabled={swap.isPending || !(amountNum > 0) || insufficient}
          onClick={() => swap.mutate()}
          className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-foreground text-background px-5 py-3 text-sm font-bold shadow-sm hover:shadow-md hover:-translate-y-px transition disabled:opacity-50 disabled:translate-y-0"
        >
          {swap.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {insufficient ? `Insufficient ${token.symbol}` : `Swap for WORK`}
        </button>
        {receipt.isLoading && <p className="mt-2 text-center text-xs text-muted-foreground">Waiting for confirmation…</p>}
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          Funds settle to the protocol treasury on {chain.name}. WORK is credited to your WorkChain balance and becomes
          transferable on the L2 at mainnet genesis.
        </p>
      </Card>

      <div className="space-y-6">
        <Card>
          <h3 className="font-bold text-sm">Your settlement balances</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {flatTokens.map(({ chain: c, token: t }) => (
              <li key={`${c.id}-${t.symbol}`} className="flex items-center justify-between">
                <span className="text-muted-foreground">{c.name} · {t.symbol}</span>
                <span className="font-mono">{formatUnitsFixed(balanceOf(c.id, t.symbol), t.decimals)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h3 className="font-bold text-sm">Recent swaps</h3>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No swaps yet.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {history.map((h) => (
                <li key={h.id as string} className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    {Number(h.amount_in).toFixed(2)} {h.token_symbol as string}
                  </span>
                  <span className="font-mono">+{Number(h.work_out).toFixed(2)} WORK</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function FaucetPanel() {
  const { address, isConnected } = useAccount();
  const queryClient = useQueryClient();

  const { data: status, isLoading } = useQuery({
    queryKey: ["faucet-status", address],
    queryFn: () => faucetStatus({ data: { wallet: address! } }),
    enabled: !!address,
  });

  const claim = useMutation({
    mutationFn: () => faucetClaim({ data: { wallet: address! } }),
    onSuccess: (r) => {
      toast.success(`Claimed ${r.claimed} testnet WORK`);
      queryClient.invalidateQueries({ queryKey: ["faucet-status"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <Card>
        <div className="flex items-center gap-2">
          <Droplets className="h-5 w-5 text-primary" />
          <h2 className="font-display font-bold text-lg">Sepolia WorkChain faucet</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
          Claim <strong>1 testnet WORK</strong> per day. Limited to one claim per wallet and per network address every
          24 hours so the testnet supply stays usable for everyone.
        </p>

        {!isConnected ? (
          <div className="mt-6 flex justify-center"><UserConnectButton /></div>
        ) : (
          <div className="mt-6">
            <div className="rounded-2xl border border-border bg-muted/30 p-4 text-sm">
              {isLoading ? (
                <span className="text-muted-foreground">Checking eligibility…</span>
              ) : status?.eligible ? (
                <span className="inline-flex items-center gap-2 font-semibold text-primary">
                  <ShieldCheck className="h-4 w-4" /> Eligible — 1 WORK available
                </span>
              ) : (
                <span className="text-muted-foreground">
                  {status?.reason}. Next claim{" "}
                  {status?.nextClaimAt ? new Date(status.nextClaimAt).toLocaleString() : "in 24 hours"}.
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={!status?.eligible || claim.isPending}
              onClick={() => claim.mutate()}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-5 py-3 text-sm font-bold shadow-sm hover:shadow-md hover:-translate-y-px transition disabled:opacity-50 disabled:translate-y-0"
            >
              {claim.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Claim 1 testnet WORK
            </button>
          </div>
        )}
      </Card>

      <Card>
        <h3 className="font-bold text-sm">Faucet rules</h3>
        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
          <li>1 WORK per wallet per 24 hours</li>
          <li>1 claim per network address per 24 hours</li>
          <li>Testnet WORK carries no market value</li>
          <li>Abuse resets eligibility for the wallet</li>
        </ul>
      </Card>
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-border bg-card p-6 shadow-sm ${className}`}>{children}</div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <dt>{label}</dt>
      <dd className="font-mono text-foreground">{value}</dd>
    </div>
  );
}
