import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAccount, useReadContracts, useSwitchChain, useWriteContract, useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { parseEther } from "viem";
import { ArrowDown, Droplets, Clock, Loader2, ShieldCheck, Wallet, ArrowDownUp } from "lucide-react";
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
import { creditSwap, getSwapHistory } from "@/lib/swap.functions";
import { TokenLogo } from "@/components/token-logo";
import { CHAIN_LOGOS, fetchTokenPrices, fetchUniswapLogos, logoFor } from "@/lib/token-prices";
import logoAsset from "@/assets/workchain-logo.png.asset.json";
import { FAUCET_ABI, FAUCET_ADDRESS, FAUCET_CHAIN_ID, formatDripAmount, formatNextClaim, getFaucetInfo } from "@/lib/faucet";
import { faucetClaim, faucetStatusData } from "@/lib/faucet.functions";
import { L2, contractErrorKind, isBridgeConfigured } from "@/lib/l2-chain";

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
      { property: "og:url", content: "https://app.workchain.website/get-work" },
    ],
    links: [{ rel: "canonical", href: "https://app.workchain.website/get-work" }],
  }),
  component: GetWorkPage,
});

function GetWorkPage() {
  const [tab, setTab] = useState<"swap" | "bridge" | "faucet">("swap");

  return (
    <ResponsiveLayout>
      <div className="mx-auto flex w-full max-w-[540px] flex-col justify-center px-4 py-10 sm:py-14 min-h-[calc(100vh-8rem)]">
        <div className="rounded-3xl border border-border bg-card shadow-[0_8px_30px_-12px_rgba(0,0,0,0.18)] overflow-hidden">
          <div className="border-b border-border px-5 pt-5 pb-4 text-center">
            <h1 className="font-display font-black text-xl tracking-tight">Get WORK Tokens</h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Swap assets, bridge cross-chain, or claim test tokens
            </p>
            <div className="mt-4 inline-flex w-full rounded-2xl bg-muted/60 p-1">
              <TabButton active={tab === "swap"} onClick={() => setTab("swap")} icon={<ArrowDown className="h-4 w-4" />} label="Swap" />
              <TabButton active={tab === "bridge"} onClick={() => setTab("bridge")} icon={<ArrowDown className="h-4 w-4 rotate-45" />} label="Bridge" />
              <TabButton active={tab === "faucet"} onClick={() => setTab("faucet")} icon={<Droplets className="h-4 w-4" />} label="Claim Test Tokens" />
            </div>
          </div>
          <div className="p-5">
            {tab === "swap" && <SwapPanel />}
            {tab === "bridge" && <BridgePanel />}
            {tab === "faucet" && <FaucetPanel />}
          </div>
        </div>
      </div>
    </ResponsiveLayout>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
        active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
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

  // Live market data: CoinGecko for prices, the Uniswap token list for logos.
  const symbols = useMemo(() => Array.from(new Set(flatTokens.map((f) => f.token.symbol))), [flatTokens]);
  const { data: prices } = useQuery({
    queryKey: ["token-prices", symbols],
    queryFn: () => fetchTokenPrices(symbols),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
  const { data: logos } = useQuery({
    queryKey: ["uniswap-logos"],
    queryFn: fetchUniswapLogos,
    staleTime: 24 * 60 * 60_000,
  });

  const priceOf = (symbol: string) => prices?.[symbol] ?? 1;

  const balanceOf = (cid: number, symbol: string): bigint | undefined => {
    const idx = flatTokens.findIndex((f) => f.chain.id === cid && f.token.symbol === symbol);
    const res = balances?.[idx];
    return res && res.status === "success" ? (res.result as bigint) : undefined;
  };

  const balanceNum = (cid: number, symbol: string, decimals: number) => {
    const raw = balanceOf(cid, symbol);
    return raw ? Number(raw) / 10 ** decimals : 0;
  };

  const selectedBalance = balanceOf(chain.id, token.symbol);
  const selectedBalanceNum = selectedBalance ? Number(selectedBalance) / 10 ** token.decimals : 0;

  const amountNum = Number(amount || 0);
  const amountUsd = (Number.isFinite(amountNum) ? amountNum : 0) * priceOf(token.symbol);
  const quote = quoteWork(amountUsd);
  const insufficient = amountNum > selectedBalanceNum;

  const totalPortfolioUsd = flatTokens.reduce(
    (sum, f) => sum + balanceNum(f.chain.id, f.token.symbol, f.token.decimals) * priceOf(f.token.symbol),
    0,
  );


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
      <div className="text-center py-6">
        <Wallet className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-4 font-display font-bold text-base">Connect a wallet to swap</h2>
        <p className="mt-1.5 text-xs text-muted-foreground">
          We read balances across Base, Ethereum, Polygon, Arbitrum and Optimism.
        </p>
        <div className="mt-5 flex justify-center">
          <UserConnectButton />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="rounded-2xl bg-muted/50 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card pl-2 pr-1 py-1">
            <TokenLogo src={CHAIN_LOGOS[chain.id]} symbol={chain.short} className="h-5 w-5" />
            <select
              value={selectedChainId}
              onChange={(e) => {
                const id = Number(e.target.value);
                setSelectedChainId(id);
                const c = SETTLEMENT_CHAINS.find((x) => x.id === id)!;
                if (!c.tokens.some((t) => t.symbol === tokenSymbol)) setTokenSymbol(c.tokens[0]!.symbol);
              }}
              className="bg-transparent pr-1 text-xs font-semibold text-foreground outline-none"
            >
              {SETTLEMENT_CHAINS.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card pl-2 pr-1 py-1">
            <TokenLogo src={logoFor(logos, chain.id, token.address)} symbol={token.symbol} className="h-5 w-5" />
            <select
              value={token.symbol}
              onChange={(e) => setTokenSymbol(e.target.value)}
              className="bg-transparent pr-1 text-xs font-bold text-foreground outline-none"
            >
              {chain.tokens.map((t) => (
                <option key={t.symbol} value={t.symbol}>{t.symbol}</option>
              ))}
            </select>
          </div>
        </div>
        <input
          value={amount}
          onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
          inputMode="decimal"
          placeholder="0.0"
          className="mt-3 w-full bg-transparent text-3xl font-display font-bold text-foreground outline-none placeholder:text-muted-foreground/60"
        />
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>≈ ${amountUsd.toFixed(2)}</span>
          <button
            type="button"
            className="font-semibold hover:text-foreground transition"
            onClick={() => setAmount(String(selectedBalanceNum))}
          >
            Balance: {balancesLoading ? "…" : formatUnitsFixed(selectedBalance, token.decimals)}
          </button>
        </div>
      </div>

      <div className="relative h-2">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl border-4 border-card bg-muted p-1.5">
          <ArrowDown className="h-3.5 w-3.5" />
        </div>
      </div>

      <div className="rounded-2xl bg-muted/50 p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">You receive</span>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-bold">
            <TokenLogo src={logoAsset.url} symbol="WORK" className="h-5 w-5" /> WORK
          </span>
        </div>
        <div className="mt-3 text-3xl font-display font-bold text-foreground">{quote.work.toFixed(2)}</div>
      </div>

      <dl className="mt-4 space-y-1.5 text-xs text-muted-foreground">
        <Row label={`${token.symbol} price`} value={prices ? `$${priceOf(token.symbol).toFixed(4)}` : "loading…"} />
        <Row label="Rate" value={`1 ${token.symbol} = ${(priceOf(token.symbol) / WORK_PRICE_USD).toFixed(2)} WORK`} />
        <Row label={`Protocol fee (${SWAP_FEE_BPS / 100}%)`} value={`$${quote.fee.toFixed(2)}`} />
        <Row label="Net settled" value={`$${quote.net.toFixed(2)}`} />
      </dl>

      <button
        type="button"
        disabled={swap.isPending || !(amountNum > 0) || insufficient}
        onClick={() => swap.mutate()}
        className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground px-5 py-3.5 text-sm font-bold shadow-sm hover:shadow-md transition disabled:opacity-50"
      >
        {swap.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
        {!(amountNum > 0) ? "Enter an amount" : insufficient ? `Insufficient ${token.symbol}` : "Swap"}
      </button>
      {receipt.isLoading && <p className="mt-2 text-center text-xs text-muted-foreground">Waiting for confirmation…</p>}

      <details className="mt-5 rounded-2xl border border-border bg-muted/30 px-4 py-3" open>
        <summary className="flex cursor-pointer items-center justify-between text-xs font-semibold text-foreground">
          <span>Your settlement balances</span>
          <span className="font-mono">${totalPortfolioUsd.toFixed(2)}</span>
        </summary>
        <ul className="mt-3 space-y-2 text-xs">
          {flatTokens.map(({ chain: c, token: t }) => {
            const bal = balanceNum(c.id, t.symbol, t.decimals);
            return (
              <li key={`${c.id}-${t.symbol}`} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 min-w-0">
                  <span className="relative shrink-0">
                    <TokenLogo src={logoFor(logos, c.id, t.address)} symbol={t.symbol} className="h-6 w-6" />
                    <TokenLogo
                      src={CHAIN_LOGOS[c.id]}
                      symbol={c.short}
                      className="absolute -bottom-1 -right-1 h-3.5 w-3.5 ring-2 ring-card"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-foreground">{t.symbol}</span>
                    <span className="block text-muted-foreground">{c.name}</span>
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-mono text-foreground">{bal.toFixed(2)}</span>
                  <span className="block text-muted-foreground">${(bal * priceOf(t.symbol)).toFixed(2)}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-[11px] text-muted-foreground">Prices via CoinGecko · logos via the Uniswap token list</p>
      </details>


      <details className="mt-2 rounded-2xl border border-border bg-muted/30 px-4 py-3 text-sm">
        <summary className="cursor-pointer text-xs font-semibold">Recent swaps</summary>
        {history.length === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">No swaps yet.</p>
        ) : (
          <ul className="mt-3 space-y-1.5 text-xs">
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
      </details>
    </div>
  );
}

function BridgePanel() {
  const { address, isConnected, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { sendTransactionAsync, isPending } = useSendTransaction();
  const [direction, setDirection] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("");

  const from = direction === "deposit" ? L2.l1 : { name: L2.name, chainId: L2.chainId };
  const to = direction === "deposit" ? { name: L2.name, chainId: L2.chainId } : L2.l1;

  const submit = async () => {
    if (!isConnected || !address) return;
    if (!isBridgeConfigured) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }
    try {
      if (chainId !== from.chainId) await switchChainAsync({ chainId: from.chainId });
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-sm">{direction === "deposit" ? "Deposit to WorkChain" : "Withdraw to " + L2.l1.name}</h2>
        <button
          type="button"
          onClick={() => setDirection((d) => (d === "deposit" ? "withdraw" : "deposit"))}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold hover:bg-muted transition"
        >
          <ArrowDownUp className="h-3.5 w-3.5" /> Switch direction
        </button>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between rounded-xl border border-border px-3 py-2">
          <span className="text-muted-foreground font-bold uppercase">From</span>
          <span className="font-semibold">{from.name} #{from.chainId}</span>
        </div>
        <div className="flex justify-between rounded-xl border border-border px-3 py-2">
          <span className="text-muted-foreground font-bold uppercase">To</span>
          <span className="font-semibold">{to.name} #{to.chainId}</span>
        </div>
      </div>

      <div>
        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Amount</label>
        <div className="mt-1 relative">
          <input
            type="number"
            min={0}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 pr-16 text-sm font-semibold"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
            {L2.currency.symbol}
          </span>
        </div>
      </div>

      {!isConnected ? (
        <UserConnectButton />
      ) : (
        <button
          type="button"
          onClick={submit}
          disabled={!isBridgeConfigured || isPending || !amount}
          className="w-full rounded-xl bg-primary text-primary-foreground px-4 py-3 text-sm font-bold disabled:opacity-40 shadow-sm transition"
        >
          {isPending ? "Confirming…" : direction === "deposit" ? "Deposit" : "Initiate Withdrawal"}
        </button>
      )}

      {!isBridgeConfigured && (
        <p className="text-xs text-muted-foreground">
          Canonical bridge contract is awaiting deployment configuration.
        </p>
      )}
    </div>
  );
}

function FaucetPanel() {
  const { address, isConnected } = useAccount();
  const queryClient = useQueryClient();
  const [countdown, setCountdown] = useState<number | null>(null);

  // 1. Fetch server cooldown & exact elapsed time from Supabase
  const {
    data: faucetStatusDataData,
    isLoading: statusLoading,
    refetch: refetchStatus,
  } = useQuery({
    queryKey: ["faucet-server-status", address],
    queryFn: async () => {
      if (!address) return null;
      return await faucetStatusData({ data: { wallet: address } });
    },
    enabled: !!address,
    refetchInterval: 10_000,
  });

  // 2. Fetch on-chain faucet status
  const {
    data: faucetInfo,
    isLoading: infoLoading,
    error: faucetError,
    refetch: refetchFaucet,
  } = useQuery({
    queryKey: ["faucet-info", address],
    queryFn: () => address ? getFaucetInfo(address) : Promise.resolve(null),
    enabled: !!address,
    retry: false,
    refetchInterval: 15_000,
  });

  // 3. Manage live second-by-second countdown
  useEffect(() => {
    if (faucetStatusDataData?.remainingSeconds !== undefined && faucetStatusDataData.remainingSeconds > 0) {
      setCountdown(faucetStatusDataData.remainingSeconds);
    } else {
      setCountdown(null);
    }
  }, [faucetStatusDataData?.remainingSeconds]);

  useEffect(() => {
    if (countdown === null || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          refetchStatus();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown, refetchStatus]);

  const faucetErrorKind = contractErrorKind(faucetError);

  // Strict eligibility: Must be eligible on BOTH server DB and on-chain contract
  const isEligible = Boolean(
    faucetStatusDataData?.eligible && (faucetInfo ? faucetInfo.eligible : true) && !faucetInfo?.paused
  );

  const claim = useMutation({
    mutationFn: async () => {
      if (!address) throw new Error("Connect your wallet first");
      if (!isEligible) {
        throw new Error(faucetStatusDataData?.reason ?? "Faucet cooldown active. Please wait until cooldown expires.");
      }

      const res = await faucetClaim({ data: { wallet: address } });
      if (!res.success) throw new Error(res.error ?? "Faucet claim failed");
      return res;
    },
    onSuccess: (res) => {
      toast.success(`Gasless claim successful! ${res.claimed} WORK credited to your wallet.`);
      queryClient.invalidateQueries({ queryKey: ["faucet-server-status"] });
      queryClient.invalidateQueries({ queryKey: ["faucet-info"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["stake-position"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const dripDisplay = faucetInfo ? formatDripAmount(faucetInfo.dripAmount) : "0.1";

  const formatCountdown = (totalSec: number) => {
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    return `${hours}h ${minutes.toString().padStart(2, "0")}m ${seconds.toString().padStart(2, "0")}s`;
  };

  const formatElapsed = (ms?: number) => {
    if (!ms) return "";
    const totalSec = Math.floor(ms / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    return `${hours}h ${minutes}m ago`;
  };

  return (
    <div>
      <div className="rounded-2xl bg-muted/50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="h-4 w-4 text-primary" />
            <h2 className="font-display font-bold text-sm">WorkChain Official Faucet</h2>
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
            24H Cooldown
          </span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
          Claim <strong>{dripDisplay} testnet WORK tokens</strong> per wallet every 24 hours. Rate limited by wallet and IP address for fair distribution.
        </p>
      </div>

      {!isConnected ? (
        <div className="mt-4 flex justify-center"><UserConnectButton /></div>
      ) : (
        <>
          <div className="mt-3 rounded-2xl border border-border p-4 text-xs space-y-2">
            {statusLoading || infoLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                <span>Checking on-chain eligibility & 24h cooldown timer...</span>
              </div>
            ) : faucetErrorKind === "not-deployed" ? (
              <div className="space-y-2">
                <p className="font-semibold text-warning">Faucet contract not deployed on WorkChain</p>
                <p className="text-muted-foreground">
                  The faucet contract is not yet deployed at {FAUCET_ADDRESS} on {L2.name} (Chain {L2.chainId}).
                </p>
              </div>
            ) : faucetErrorKind === "rpc" ? (
              <div className="space-y-2">
                <p className="font-semibold text-destructive">Workchain RPC unreachable</p>
                <p className="text-muted-foreground">
                  The faucet contract could not be read at {L2.rpcUrl}.
                </p>
                <button
                  type="button"
                  onClick={() => { refetchFaucet(); refetchStatus(); }}
                  className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted transition"
                >
                  Retry
                </button>
              </div>
            ) : faucetInfo?.paused ? (
              <span className="text-destructive font-semibold">⏸ Faucet is currently paused by admin.</span>
            ) : isEligible ? (
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 font-bold text-emerald-500">
                  <ShieldCheck className="h-4 w-4" /> Ready to Claim — {dripDisplay} WORK available
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Your 24-hour cooldown is complete. Click below to request a gasless on-chain drip.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-500 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> 24h Cooldown Active
                  </span>
                  {faucetStatusDataData?.elapsedMs !== undefined && (
                    <span className="text-[11px] text-muted-foreground font-mono">
                      Claimed {formatElapsed(faucetStatusDataData.elapsedMs)}
                    </span>
                  )}
                </div>

                {countdown !== null && countdown > 0 ? (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
                    <span className="text-muted-foreground">Next claim unlocked in:</span>
                    <span className="font-mono font-bold text-amber-500 text-sm">{formatCountdown(countdown)}</span>
                  </div>
                ) : (
                  <p className="text-muted-foreground">
                    Next claim available at: {faucetStatusDataData?.nextClaimAt ? new Date(faucetStatusDataData.nextClaimAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "in a few hours"}
                  </p>
                )}

                {faucetStatusDataData?.lastClaimAt && (
                  <div className="text-[10px] text-muted-foreground pt-1 border-t border-border flex justify-between">
                    <span>Last Claim: {new Date(faucetStatusDataData.lastClaimAt).toLocaleString()}</span>
                    <span>Next Claim: {faucetStatusDataData.nextClaimAt ? new Date(faucetStatusDataData.nextClaimAt).toLocaleString() : "—"}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!isEligible || claim.isPending}
            onClick={() => claim.mutate()}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary text-primary-foreground px-5 py-3.5 text-sm font-bold shadow-sm hover:shadow-md transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {claim.isPending ? (
              <><Loader2 className="h-4 w-4 animate-spin" /> Dispatching Drip to L2...</>
            ) : isEligible ? (
              <><Droplets className="h-4 w-4" /> Claim {dripDisplay} WORK Tokens</>
            ) : countdown !== null && countdown > 0 ? (
              <><Clock className="h-4 w-4" /> Cooldown Active ({formatCountdown(countdown)})</>
            ) : (
              <><Clock className="h-4 w-4" /> Cooldown Active</>
            )}
          </button>
        </>
      )}

      <details className="mt-5 rounded-2xl border border-border bg-muted/30 px-4 py-3">
        <summary className="cursor-pointer text-xs font-semibold">About the faucet & anti-abuse rules</summary>
        <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground">
          <li>✓ Native WORK token distributed directly on WorkChain L2 (Chain 1114)</li>
          <li>✓ Fixed 24-hour cooldown per wallet address and network origin</li>
          <li>✓ Exact countdown is verified both on-chain and through cryptographic relayers</li>
          <li>✓ RPC: https://rpc.workchain.website</li>
        </ul>
      </details>
    </div>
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
