import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useAccount, useReadContract, useWriteContract, useSwitchChain, useChainId, useWaitForTransactionReceipt } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, Check, ExternalLink, BadgeCheck, EyeOff, Layers } from "lucide-react";
import {
  ERC20_TRANSFER_ABI, PREMIUM_CHAIN, PREMIUM_THRESHOLD_USDC, PREMIUM_TREASURY,
  USDC_BASE_ADDRESS, USDC_DECIMALS, unitsToUsdc, usdcToUnits,
} from "@/lib/premium";
import {
  activatePremium, addAccountType, getAccountTypes, getProfile, type AccountType,
} from "@/lib/marketplace";

export const Route = createFileRoute("/dashboard/premium")({
  component: DashboardPremium,
});

const BENEFITS = [
  "Hold multiple account types on one wallet (Freelancer + Client + Anonymous)",
  "Post jobs anonymously — no KYC required",
  "Run ChainHub campaigns for your organisation",
  "Priority placement in search results",
  "Verified premium badge on your profile",
];

function DashboardPremium() {
  const { address } = useAccount();
  const qc = useQueryClient();
  const chainId = useChainId();
  const { switchChain, isPending: switching } = useSwitchChain();

  const [amount, setAmount] = useState<string>(PREMIUM_THRESHOLD_USDC.toString());

  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address!),
    enabled: !!address,
  });
  const { data: types = [] } = useQuery({
    queryKey: ["account-types", address],
    queryFn: () => getAccountTypes(address!),
    enabled: !!address,
  });

  const { data: usdcBal } = useReadContract({
    abi: ERC20_TRANSFER_ABI,
    address: USDC_BASE_ADDRESS,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId: PREMIUM_CHAIN.id,
    query: { enabled: !!address },
  });

  const isPremium = !!profile?.is_premium;
  const currentEscrow = Number(profile?.escrow_balance_usdc ?? 0);
  const availableBal = unitsToUsdc(usdcBal as bigint | undefined);
  const onCorrectChain = chainId === PREMIUM_CHAIN.id;

  const { writeContractAsync, isPending: sending, data: txHash } = useWriteContract();
  const { isLoading: confirming, isSuccess: confirmed } = useWaitForTransactionReceipt({
    hash: txHash, chainId: PREMIUM_CHAIN.id,
  });

  const activate = useMutation({
    mutationFn: (payload: { tx: string; amt: number }) =>
      activatePremium({ address: address!, tx_hash: payload.tx, amount_usdc: payload.amt }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile", address] });
    },
  });

  // Auto-activate premium once the tx confirms
  const numericAmount = Number(amount) || 0;
  useEffect(() => {
    if (confirmed && txHash && !activate.isPending && !activate.isSuccess) {
      activate.mutate({ tx: txHash, amt: numericAmount });
    }
  }, [confirmed, txHash, numericAmount, activate]);

  const canSubmit = !!address && onCorrectChain && numericAmount >= PREMIUM_THRESHOLD_USDC && availableBal >= numericAmount;

  const onDeposit = async () => {
    if (!address) return;
    await writeContractAsync({
      abi: ERC20_TRANSFER_ABI,
      address: USDC_BASE_ADDRESS,
      functionName: "transfer",
      args: [PREMIUM_TREASURY, usdcToUnits(numericAmount)],
      chainId: PREMIUM_CHAIN.id,
    });
  };

  const missingTypes = useMemo<AccountType[]>(
    () => (["freelancer", "client", "anonymous"] as AccountType[]).filter((t) => !types.includes(t)),
    [types],
  );

  const addType = useMutation({
    mutationFn: (t: AccountType) => addAccountType(address!, t),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["account-types", address] }),
  });

  return (
    <div>
      <div className="flex items-center gap-2">
        <Crown className="h-6 w-6" />
        <h1 className="font-display font-black text-3xl md:text-4xl tracking-tight">Premium</h1>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Deposit USDC on Base to unlock premium features and multi-account.</p>

      <div className="mt-8 grid lg:grid-cols-[1fr_360px] gap-6">
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-xl">Deposit USDC</h2>
            {isPremium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-foreground text-background px-2.5 py-1 text-xs font-bold uppercase">
                <Check className="h-3 w-3" /> Premium active
              </span>
            )}
          </div>

          <div className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
            <Info label="Network" value={PREMIUM_CHAIN.name} />
            <Info label="Your USDC balance" value={`$${availableBal.toLocaleString(undefined, { maximumFractionDigits: 2 })}`} />
            <Info label="Current escrow" value={`$${currentEscrow.toLocaleString()}`} />
            <Info label="Minimum deposit" value={`$${PREMIUM_THRESHOLD_USDC.toLocaleString()} USDC`} />
          </div>

          <div className="mt-6">
            <label className="text-xs font-semibold">Deposit amount (USDC)</label>
            <input
              type="number"
              min={PREMIUM_THRESHOLD_USDC}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="input mt-1"
            />
            <div className="mt-2 text-xs text-muted-foreground">
              Funds go to the WORK CHAIN treasury and are credited to your escrow balance. Refundable per platform terms.
            </div>
          </div>

          {!onCorrectChain && (
            <button
              onClick={() => switchChain({ chainId: PREMIUM_CHAIN.id })}
              disabled={switching}
              className="mt-6 w-full rounded-md border border-border px-4 py-2.5 text-sm font-bold hover:bg-muted transition disabled:opacity-50"
            >
              {switching ? "Switching…" : `Switch to ${PREMIUM_CHAIN.name}`}
            </button>
          )}

          {onCorrectChain && (
            <button
              onClick={onDeposit}
              disabled={!canSubmit || sending || confirming || activate.isPending}
              className="mt-6 w-full rounded-md bg-foreground text-background px-4 py-2.5 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
            >
              {sending ? "Confirm in wallet…"
                : confirming ? "Waiting for confirmation…"
                : activate.isPending ? "Activating premium…"
                : activate.isSuccess ? "Premium activated ✓"
                : `Deposit $${numericAmount.toLocaleString()} USDC`}
            </button>
          )}

          {availableBal < numericAmount && onCorrectChain && (
            <div className="mt-3 text-xs text-destructive">
              Not enough USDC on {PREMIUM_CHAIN.name}. Bridge or fund your wallet first.
            </div>
          )}

          {txHash && (
            <a
              href={`https://basescan.org/tx/${txHash}`}
              target="_blank" rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              View transaction <ExternalLink className="h-3 w-3" />
            </a>
          )}

          {activate.isError && (
            <div className="mt-3 text-xs text-destructive">
              Tx confirmed but activation failed: {(activate.error as Error).message}
            </div>
          )}

          <div className="mt-6 text-[11px] text-muted-foreground break-all">
            Treasury: <span className="font-mono">{PREMIUM_TREASURY}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold text-xl">Premium unlocks</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {BENEFITS.map((b) => (
              <li key={b} className="flex gap-2">
                <Check className="h-4 w-4 mt-0.5 shrink-0 text-primary" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {isPremium && missingTypes.length > 0 && (
        <div className="mt-8 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-bold text-xl flex items-center gap-2"><Layers className="h-5 w-5" /> Add another account type</h2>
          <p className="mt-1 text-sm text-muted-foreground">As a premium wallet you can hold multiple account types.</p>
          <div className="mt-4 grid sm:grid-cols-3 gap-3">
            {missingTypes.map((t) => (
              <button key={t}
                onClick={() => addType.mutate(t)}
                disabled={addType.isPending}
                className="rounded-xl border border-border p-4 text-left hover:border-primary/60 transition disabled:opacity-50"
              >
                <div className="flex items-center gap-2 font-semibold capitalize">
                  {t === "anonymous" ? <EyeOff className="h-4 w-4" /> : <BadgeCheck className="h-4 w-4" />}
                  {t}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">Add {t} account</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-border p-3">
      <div className="text-[10px] uppercase font-bold text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-semibold">{value}</div>
    </div>
  );
}

// Guard against USDC_DECIMALS being unused when compiler tree-shakes info block
void USDC_DECIMALS;
