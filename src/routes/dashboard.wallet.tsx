import { FiatOnrampModal } from "@/components/fiat-onramp-modal";
import { CreditCard } from "lucide-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import {
  Wallet, Copy, Check, ArrowDownToLine, Coins, Download,
  Info, ExternalLink, ShieldCheck, RefreshCw, KeyRound, Eye, EyeOff, AlertTriangle,
  History, ArrowUpRight, ArrowDownLeft, CheckCircle2, Clock
} from "lucide-react";
import { getOrCreateLocalWallet, importLocalWalletKey, LocalInAppWallet } from "@/lib/in-app-wallet-local";
import { l2Client, L2, truncateHash } from "@/lib/l2-chain";
import { formatEther } from "viem";
import { supabase } from "@/integrations/supabase/client";
import { WORK_PRICE_USD } from "@/lib/settlement";
import { toast } from "sonner";
import { decodeTransactionData } from "@/lib/transaction-decoder";

export const Route = createFileRoute("/dashboard/wallet")({
  head: () => ({
    meta: [
      { title: "In-app wallet — WORK CHAIN" },
      { name: "description", content: "Your sovereign WORK CHAIN wallet: manage WORK token balances, export private keys, view transaction activity, and pay application bonds." },
      { property: "og:title", content: "In-app wallet — WORK CHAIN" },
      { property: "og:description", content: "Zero server secrets. Manage WORK token balances, view decoded transaction history, and export private keys from your encrypted local storage." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: WalletPage,
});

function WalletPage() {
  const { address, isConnected } = useAccount();
  const [localWallet, setLocalWallet] = useState<LocalInAppWallet | null>(null);
  const [importKey, setImportKey] = useState("");
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [showOnrampModal, setShowOnrampModal] = useState(false);
  const [copiedPk, setCopiedPk] = useState(false);

  useEffect(() => {
    setLocalWallet(getOrCreateLocalWallet());
  }, []);

  const effectiveAddress = localWallet?.address || address || "";

  const { data: balances, isLoading, refetch } = useQuery({
    queryKey: ["local-wallet-balances", effectiveAddress, address],
    queryFn: async () => {
      let inAppWork = 0;
      let connectedWork = 0;
      let stakedWork = 0;

      // 1. In-app wallet balance
      if (effectiveAddress) {
        try {
          const wei = await l2Client.getBalance({ address: effectiveAddress as `0x${string}` });
          inAppWork = Number(formatEther(wei));
        } catch {}
      }

      // 2. Connected wallet balance (MetaMask / Wagmi)
      if (address) {
        try {
          const wei = await l2Client.getBalance({ address: address as `0x${string}` });
          connectedWork = Number(formatEther(wei));
        } catch {}

        try {
          const { data } = await supabase
            .from("profiles")
            .select("work_staked")
            .eq("address", address.toLowerCase())
            .maybeSingle();
          stakedWork = Number(data?.work_staked ?? 0);
        } catch {}
      }

      return {
        inAppWork,
        connectedWork,
        stakedWork,
        totalWork: inAppWork + connectedWork + stakedWork,
      };
    },
    enabled: !!effectiveAddress || !!address,
    refetchInterval: 10000,
  });

  // Fetch recent activity for the user's addresses
  const { data: recentActivity, isLoading: activityLoading } = useQuery({
    queryKey: ["wallet-activity", effectiveAddress, address],
    queryFn: async () => {
      const addrs = [effectiveAddress, address].filter(Boolean).map((a) => a!.toLowerCase());
      if (addrs.length === 0) return [];

      const { data: claims } = await supabase
        .from("faucet_claims")
        .select("id, created_at, amount_work, wallet_address")
        .in("wallet_address", addrs)
        .order("created_at", { ascending: false })
        .limit(10);

      const items = (claims || []).map((c: any) => ({
        id: c.id,
        type: "Faucet Claim",
        action: `Claimed ${c.amount_work} WORK (Testnet)`,
        category: "faucet" as const,
        badgeColor: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
        timestamp: c.created_at,
        amount: `+${c.amount_work} WORK`,
        status: "Confirmed",
        wallet: c.wallet_address,
      }));

      return items;
    },
    enabled: !!effectiveAddress || !!address,
    refetchInterval: 15000,
  });

  const handleImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!importKey.trim()) return;
    try {
      const imported = importLocalWalletKey(importKey.trim());
      setLocalWallet(imported);
      setImportKey("");
      toast.success("Wallet key imported and stored locally!");
      refetch();
    } catch (err: any) {
      toast.error(err.message || "Failed to import wallet key");
    }
  };

  const inAppBalance = balances?.inAppWork ?? 0;
  const metamaskBalance = balances?.connectedWork ?? 0;
  const stakedBalance = balances?.stakedWork ?? 0;
  const totalBalance = balances?.totalWork ?? 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight flex items-center gap-2.5">
            <Wallet className="h-6 w-6 text-primary" /> In-App Sovereign WORK Wallet
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Zero server secrets. Keys are encrypted exclusively in your browser. All WORK balances count towards staking perks.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start">
          <button
            type="button"
            onClick={() => setShowOnrampModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-foreground text-background px-4 py-2 text-xs font-bold shadow-sm hover:opacity-90 active:scale-95 transition cursor-pointer"
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Top Up with Card (Visa/Mastercard)</span>
          </button>

          <button
            onClick={() => { refetch(); toast.success("Balances refreshed!"); }}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card hover:bg-muted px-3.5 py-2 text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {/* Top 3 WORK Balance Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">In-App Liquid WORK</span>
            <Coins className="h-4 w-4 text-primary" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-black text-foreground">
            {inAppBalance.toFixed(2)} <span className="text-xs font-mono text-muted-foreground">WORK</span>
          </div>
          <div className="text-[11px] text-muted-foreground">
            ≈ ${(inAppBalance * WORK_PRICE_USD).toFixed(2)} USD (In-App)
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">MetaMask Liquid WORK</span>
            <Wallet className="h-4 w-4 text-primary" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-black text-foreground">
            {metamaskBalance.toFixed(2)} <span className="text-xs font-mono text-muted-foreground">WORK</span>
          </div>
          <div className="text-[11px] text-muted-foreground">
            ≈ ${(metamaskBalance * WORK_PRICE_USD).toFixed(2)} USD (Connected Wallet)
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 space-y-2 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Total WORK Staked &amp; Held</span>
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-black text-foreground">
            {totalBalance.toFixed(2)} <span className="text-xs font-mono text-muted-foreground">WORK</span>
          </div>
          <div className="text-[11px] text-emerald-600 font-semibold">
            {stakedBalance.toFixed(0)} Staked • All WORK Counts Towards Perks
          </div>
        </div>
      </div>

      {/* In-App Wallet Address & Private Key Export */}
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">In-App Wallet Keys &amp; Export</h3>
          </div>
          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
            Encrypted Client-Side
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">In-App Deposit Address</label>
            <div className="flex items-center gap-2 font-mono text-xs bg-muted/50 p-2.5 rounded-xl border border-border">
              <span className="truncate flex-1">{localWallet?.address || "Generating..."}</span>
              <button
                onClick={() => {
                  if (!localWallet?.address) return;
                  navigator.clipboard.writeText(localWallet.address);
                  setCopiedAddr(true);
                  toast.success("Address copied!");
                  setTimeout(() => setCopiedAddr(false), 1500);
                }}
                className="p-1 hover:text-primary transition cursor-pointer"
                title="Copy Address"
              >
                {copiedAddr ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Private Key (Export to MetaMask / Rabby)</label>
              <button
                type="button"
                onClick={() => setShowPrivateKey((v) => !v)}
                className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer font-semibold"
              >
                {showPrivateKey ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                <span>{showPrivateKey ? "Hide Key" : "Reveal Private Key"}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs bg-muted/50 p-2.5 rounded-xl border border-border">
              <span className="truncate flex-1">
                {showPrivateKey
                  ? localWallet?.privateKey || "No key generated"
                  : "••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••"}
              </span>
              {showPrivateKey && (
                <button
                  onClick={() => {
                    if (!localWallet?.privateKey) return;
                    navigator.clipboard.writeText(localWallet.privateKey);
                    setCopiedPk(true);
                    toast.success("Private key copied! Do not share it with anyone.");
                    setTimeout(() => setCopiedPk(false), 1500);
                  }}
                  className="p-1 hover:text-primary transition cursor-pointer"
                  title="Copy Private Key"
                >
                  {copiedPk ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-[11px] text-muted-foreground flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              Your private key is stored exclusively in your browser's local encrypted storage. You can import this key into MetaMask, Rainbow, or Rabby at any time to control your in-app WORK directly.
            </span>
          </div>
        </div>
      </div>

      {/* Import / Link Wallet Key */}
      <form
        onSubmit={handleImport}
        className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Download className="h-4 w-4 text-primary" />
            <span>Import Existing Private Key or Address</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Import an existing private key (0x...) or EVM address to use your own keys for the in-app wallet. All balances settle in native <strong>WORK</strong> token.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="password"
            value={importKey}
            onChange={(e) => setImportKey(e.target.value)}
            placeholder="0x your 64-character private key or address"
            className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 font-mono text-xs outline-none focus:border-primary font-medium"
          />
          <button
            type="submit"
            disabled={!importKey.trim()}
            className="rounded-xl bg-foreground text-background px-5 py-2.5 text-xs font-bold hover:opacity-90 transition disabled:opacity-50 cursor-pointer shadow-xs whitespace-nowrap"
          >
            Import Key
          </button>
        </div>
      </form>

      {/* Wallet Activity & Decoded History Section */}
      <div className="rounded-2xl border border-border bg-card p-6 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">Decoded Activity &amp; Transaction History</h3>
          </div>
          <Link
            to="/chain/explorer"
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
          >
            <span>Block Explorer</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        {activityLoading ? (
          <div className="text-xs text-muted-foreground py-4 text-center">Loading transaction history...</div>
        ) : !recentActivity || recentActivity.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-xs text-muted-foreground">No recent transaction history recorded for this wallet.</p>
            <Link
              to="/get-work"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 transition"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>Claim Initial Test WORK Tokens</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentActivity.map((item: any) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                      {item.type}
                    </span>
                    <span className="font-semibold text-foreground">{item.action}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    <span>{new Date(item.timestamp).toLocaleString()}</span>
                    <span>•</span>
                    <span className="font-mono">{truncateHash(item.wallet, 6)}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-emerald-600 block">{item.amount}</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">{item.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Direct Faucet / Token Get Action */}
      <div className="rounded-2xl border border-border bg-muted/40 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <Coins className="h-4 w-4 text-primary" />
            <span>Need Testnet WORK Tokens?</span>
          </h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Get free gas and testing tokens from the official WorkChain Faucet or swap stablecoins from Base, Ethereum, and Arbitrum.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            to="/get-work"
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-foreground text-background px-4 py-2 text-xs font-bold shadow-xs hover:opacity-90 transition whitespace-nowrap"
          >
            <span>Open Faucet &amp; Swap</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {showOnrampModal && (
        <FiatOnrampModal
          isOpen={showOnrampModal}
          onClose={() => setShowOnrampModal(false)}
          defaultAddress={effectiveAddress}
        />
      )}
    </div>
  );
}
