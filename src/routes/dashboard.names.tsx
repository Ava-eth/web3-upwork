import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, useSwitchChain, useWriteContract } from "wagmi";
import { getAddress, isAddress, type Address } from "viem";
import { AtSign, CalendarClock, Check, Coins, RefreshCw, Search, ShieldCheck, Tag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { UserConnectButton } from "@/components/wallet-error-modal";
import { WorkTokenIcon } from "@/components/work-token-icon";
import {
  WNS_ABI,
  WNS_ADDRESS,
  WNS_CHAIN_ID,
  feeFor,
  formatExpiry,
  formatWorkAmount,
  fullName,
  getPricePerYear,
  getSavedWnsLabels,
  isWnsConfigured,
  labelhash,
  lookupName,
  listWnsLabelsForAddress,
  recordWnsName,
  getPreferredWnsLabel,
  MAX_DURATION_SECONDS,
  MIN_DURATION_SECONDS,
  normalizeLabel,
  rememberWnsLabel,
  setPreferredWnsLabel,
  syncWnsProfileIdentity,
  validateLabel,
  YEAR_SECONDS,
  type NameRecord,
} from "@/lib/wns";
import { l2Client, L2, contractErrorKind, addChainToWallet, truncateHash } from "@/lib/l2-chain";

export const Route = createFileRoute("/dashboard/names")({
  head: () => ({
    meta: [
      { title: "Work Name Service — WORK CHAIN" },
      { name: "description", content: "Register and manage your human-readable .work identity on Workchain." },
      { property: "og:title", content: "Work Name Service — WORK CHAIN" },
      { property: "og:description", content: "Register, renew and manage .work names on Workchain." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: WorkNameServicePage,
});

function WorkNameServicePage() {
  const { address, chainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const queryClient = useQueryClient();
  const [input, setInput] = useState("");
  const [years, setYears] = useState(1);
  const [resolver, setResolver] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [savedLabels, setSavedLabels] = useState<string[]>([]);
  const [preferred, setPreferred] = useState<string | null>(null);

  useEffect(() => {
    setSavedLabels(getSavedWnsLabels(address));
    setPreferred(getPreferredWnsLabel(address));
  }, [address]);


  // Normalize and validate the current input
  const normalizedInput = input ? normalizeLabel(input) : "";
  const validation = normalizedInput ? validateLabel(normalizedInput) : null;
  
  // Auto-search when input is valid
  const shouldSearch = !!normalizedInput && !validation;
  
  const search = useQuery({
    queryKey: ["wns-name", normalizedInput],
    queryFn: () => lookupName(normalizedInput),
    enabled: shouldSearch,
    retry: false,
  });

  const walletBalance = useQuery({
    queryKey: ["work-balance", address],
    queryFn: async () => (address ? await l2Client.getBalance({ address: getAddress(address) }) : 0n),
    enabled: !!address,
    refetchInterval: 6_000,
  });

  const price = useQuery({
    queryKey: ["wns-price"],
    queryFn: getPricePerYear,
    enabled: isWnsConfigured,
    retry: false,
  });
  
  const saved = useQuery({
    queryKey: ["wns-owned", savedLabels, address],
    queryFn: async () => {
      const allLabels = await listWnsLabelsForAddress(address!);
      return Promise.all(
        allLabels.map((lbl: string) =>
          lookupName(lbl).catch(() => ({
            label: lbl,
            name: `${lbl}.work`,
            nameHash: labelhash(lbl),
            owner: getAddress("0x0000000000000000000000000000000000000000"),
            resolver: getAddress("0x0000000000000000000000000000000000000000"),
            expiresAt: 0,
            taken: false,
            available: true,
          }))
        )
      );
    },
    enabled: !!address,
    retry: false,
  });


  const effectivePricePerYear = price.data && price.data > 0n ? price.data : BigInt("1000000000000000000");
  const duration = Math.min(MAX_DURATION_SECONDS, Math.max(MIN_DURATION_SECONDS, years * YEAR_SECONDS));
  const registrationFee = useMemo(
    () => feeFor(effectivePricePerYear, duration),
    [effectivePricePerYear, duration],
  );
  const ownedNames = (saved.data ?? []).filter(
    (record: NameRecord) => record.taken && !!address && record.owner.toLowerCase() === address.toLowerCase(),
  );

  async function ensureChain() {
    if (chainId !== WNS_CHAIN_ID) {
      try {
        await switchChainAsync({ chainId: WNS_CHAIN_ID });
      } catch {
        await addChainToWallet();
      }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function submitWrite(action: string, request: any, success: string, cleanLabel?: string) {
    if (!address) return toast.error("Connect your wallet first.");
    setBusyAction(action);
    try {
      await ensureChain();
      const hash = await writeContractAsync(request);
      toast.info(`Transaction submitted: ${hash.slice(0, 10)}... Confirming block on WorkChain L2...`);

      // Store the name against this wallet; only claim it as the displayed identity if none is set yet.
      if (cleanLabel) {
        const hadPreferred = !!getPreferredWnsLabel(address);
        rememberWnsLabel(cleanLabel, address);
        recordWnsName(address, cleanLabel).catch(console.error);
        if (!hadPreferred) {
          syncWnsProfileIdentity(address, cleanLabel).catch(console.error);
          setPreferred(cleanLabel);
        }
        setSavedLabels(getSavedWnsLabels(address));
      }

      // Wait for on-chain block receipt with retry window
      try {
        const receipt = await l2Client.waitForTransactionReceipt({
          hash,
          timeout: 45_000,
          pollingInterval: 1_200,
        });
        if (receipt.status === "reverted") {
          toast.error("Transaction was reverted on WorkChain L2.");
          return;
        }
      } catch (receiptErr) {
        console.warn("Receipt polling timeout/notice:", receiptErr);
      }

      // Refresh on-chain state queries
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["wns-name"] }),
        queryClient.invalidateQueries({ queryKey: ["wns-owned"] }),
        queryClient.invalidateQueries({ queryKey: ["profile"] }),
        queryClient.invalidateQueries({ queryKey: ["work-balance"] }),
      ]);
      
      toast.success(success);
    } catch (error: any) {
      const message = error?.shortMessage ?? error?.message ?? "Transaction failed.";
      toast.error(message);
    } finally {
      setBusyAction(null);
    }
  }

  async function registerName(record: NameRecord) {
    if (!address || registrationFee === null) return;
    const cleanLabel = normalizeLabel(record.label);
    const exactFee = price.data ? feeFor(price.data, duration) : BigInt(registrationFee);

    if (walletBalance.data !== undefined && walletBalance.data < exactFee) {
      return toast.error(`Insufficient WORK balance. You need ${formatWorkAmount(exactFee)} WORK, but have ${formatWorkAmount(walletBalance.data)} WORK.`);
    }

    try {
      await submitWrite(
        "register",
        {
          address: WNS_ADDRESS,
          abi: WNS_ABI,
          functionName: "register",
          args: [cleanLabel, getAddress(address), BigInt(duration)],
          value: exactFee,
          chainId: WNS_CHAIN_ID,
        },
        `${record.name} registered successfully on-chain!`,
        cleanLabel
      );
      setInput("");
    } catch {
      // Error handled in submitWrite
    }
  }

  async function renewName(record: NameRecord) {
    if (registrationFee === null) return;
    const exactFee = price.data ? feeFor(price.data, duration) : BigInt(registrationFee);

    await submitWrite(
      `renew:${record.label}`,
      {
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "renew",
        args: [record.nameHash, BigInt(duration)],
        value: exactFee,
        chainId: WNS_CHAIN_ID,
      },
      `${record.name} renewed.`,
    ).catch(() => undefined);
  }

  async function updateResolver(record: NameRecord) {
    if (!isAddress(resolver)) return toast.error("Enter a valid resolver address.");
    await submitWrite(
      `resolver:${record.label}`,
      {
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "setResolver",
        args: [labelhash(record.label), getAddress(resolver) as Address],
        chainId: WNS_CHAIN_ID,
      },
      `Resolver updated for ${record.name}.`,
    ).then(() => setResolver("")).catch(() => undefined);
  }

  const record = search.data;
  const showResults = shouldSearch && (search.data || search.isError);

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground">
          <ShieldCheck className="h-4 w-4" /> Live on Workchain · Chain 1114
        </div>
        <h1 className="mt-2 text-3xl font-black">Work Name Service</h1>
        <p className="mt-1 text-sm text-muted-foreground">Register a readable .work identity for your wallet and on-chain activity.</p>
      </header>

      {!isWnsConfigured && <Notice>WNS is not configured for this deployment.</Notice>}

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <h2 className="font-bold text-lg mb-4">Search for a name</h2>
        <div className="space-y-4">
          <div className="relative">
            <AtSign className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Enter your desired name..."
              className="h-12 w-full rounded-lg border border-border bg-background pl-11 pr-20 text-base outline-none focus:border-primary transition"
              autoFocus
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">.work</span>
            {search.isFetching && (
              <RefreshCw className="absolute right-20 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary" />
            )}
          </div>
          
          {validation && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg p-3">
              <span className="font-semibold">⚠️</span>
              <span>{validation}</span>
            </div>
          )}

          {shouldSearch && search.isError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
              {contractErrorKind(search.error) === "not-deployed" ? (
                <>
                  <p className="font-semibold text-warning">WNS contract not deployed on Workchain</p>
                  <p className="mt-1 text-muted-foreground">
                    The Work Name Service registry is not yet deployed at {WNS_ADDRESS} on {L2.name} (Chain {L2.chainId}).
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-destructive">Workchain RPC error</p>
                  <p className="mt-1 text-muted-foreground">
                    {search.error instanceof Error ? search.error.message : "Availability could not be checked."}
                  </p>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => search.refetch()}>
                    <RefreshCw className="h-4 w-4" /> Retry
                  </Button>
                </>
              )}
            </div>
          )}

          {shouldSearch && price.isError && !search.isError && (
            <div className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-sm text-muted-foreground">
              Registration price could not be read from the registry, so payment is unavailable right now.
            </div>
          )}
        </div>

        {showResults && record && (
          <div className="mt-6 border-t border-border pt-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-2xl font-black">{record.name}</h3>
                  {record.available ? (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-success/10 text-success border border-success/30">
                      ✓ Available
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-destructive/10 text-destructive border border-destructive/30">
                      ✗ Taken
                    </span>
                  )}
                </div>
                {!record.available && (
                  <p className="text-sm text-muted-foreground">
                    Registered on-chain until {formatExpiry(record.expiresAt)}
                  </p>
                )}
              </div>

              {/* Price Breakdown Badge */}
              {record.available && (
                <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 shrink-0 flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-primary/10 text-primary shrink-0">
                    <Tag className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-[11px] font-black uppercase text-muted-foreground tracking-wider">Registration Cost</div>
                    <div className="text-2xl font-black text-foreground flex items-center gap-1.5">
                      <WorkTokenIcon className="h-5 w-5" />
                      <span>{formatWorkAmount(registrationFee)} WORK</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {years} year{years > 1 ? 's' : ''} @ {formatWorkAmount(effectivePricePerYear)} WORK/yr
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Registration Action Box */}
            {record.available && (
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3 shadow-sm">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="font-bold text-foreground flex items-center gap-1.5">
                      <span>On-Chain Registration Summary</span>
                    </div>
                    <div className="text-muted-foreground">
                      Domain: <strong className="text-foreground">{record.name}</strong> · Recipient: <code className="text-foreground">{address ? truncateHash(address) : "Wallet Not Connected"}</code>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground font-semibold">Total Payable Amount</div>
                    <div className="text-lg font-black text-primary font-mono">{formatWorkAmount(registrationFee)} WORK</div>
                  </div>
                </div>

                {!address ? (
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border/60">
                    <span className="text-xs text-muted-foreground font-medium">Connect your wallet to execute the on-chain purchase transaction.</span>
                    <UserConnectButton />
                  </div>
                ) : (
                  <>
                    {walletBalance.data !== undefined && walletBalance.data < registrationFee && (
                      <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs flex flex-col sm:flex-row items-center justify-between gap-2">
                        <span className="text-warning-foreground font-medium">
                          ⚠️ Insufficient balance: <strong>{formatWorkAmount(registrationFee)} WORK</strong> required, <strong>{formatWorkAmount(walletBalance.data)} WORK</strong> available.
                        </span>
                        <Link
                          to="/get-work"
                          className="inline-flex items-center gap-1 text-primary font-bold hover:underline shrink-0"
                        >
                          Claim Free WORK →
                        </Link>
                      </div>
                    )}
                    <Button 
                      onClick={() => registerName(record)} 
                      disabled={busyAction !== null || (walletBalance.data !== undefined && walletBalance.data < registrationFee)}
                      size="lg"
                      className="w-full font-bold py-3 text-sm shadow-md"
                    >
                      {busyAction === "register" ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" /> Processing On-Chain Transaction...
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" /> Pay {formatWorkAmount(registrationFee)} WORK & Register {record.name}
                        </>
                      )}
                    </Button>
                  </>
                )}
              </div>
            )}

            {record.taken && (
              <div className="mt-6 p-4 rounded-lg bg-muted/50">
                <h4 className="text-sm font-bold mb-3 text-muted-foreground uppercase">On-Chain Name Details</h4>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <Detail label="Owner" value={record.owner} mono />
                  <Detail label="Resolver" value={record.resolver} mono />
                </dl>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-bold text-lg">Registration period</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Set how long you want to register the name. Fees are paid in WORK.
            </p>
            {price.data && (
              <p className="mt-2 text-sm font-semibold">
                Price: {formatWorkAmount(price.data)} WORK per year
              </p>
            )}
          </div>
          <label className="flex items-center gap-3">
            <span className="text-sm font-semibold text-muted-foreground">Duration:</span>
            <select 
              value={years} 
              onChange={(event) => setYears(Number(event.target.value))} 
              className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm font-semibold focus:border-primary outline-none transition"
            >
              {[1, 2, 3, 5, 10].map((value) => (
                <option key={value} value={value}>
                  {value} year{value > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold">My names</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every .work name owned by this wallet. Pick the one shown across WorkChain — you can also change it in Profile settings.
            </p>
          </div>
        </div>
        {ownedNames.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
            <AtSign className="h-12 w-12 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No .work names found for this wallet.</p>
            <p className="text-xs text-muted-foreground mt-1">Register your first name above to get started.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {ownedNames.map((name: NameRecord) => (
              <article key={name.nameHash} className="rounded-xl border border-border bg-card p-6 shadow-sm hover:border-primary/50 transition">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-black">{name.name}</h3>
                      {preferred === name.label && (
                        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold uppercase text-primary">
                          Displayed
                        </span>
                      )}
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <CalendarClock className="h-4 w-4" /> 
                      Expires {formatExpiry(name.expiresAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={preferred === name.label}
                      onClick={async () => { 
                        setPreferredWnsLabel(name.label, address);
                        setPreferred(name.label);
                        if (address) await syncWnsProfileIdentity(address, name.label);
                        await queryClient.invalidateQueries({ queryKey: ["profile"] });
                        toast.success(`${name.name} is now your active platform identity.`); 
                      }}
                    >
                      <Check className="h-4 w-4" />
                      {preferred === name.label ? "Displayed name" : "Use as identity"}
                    </Button>

                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => renewName(name)} 
                      disabled={busyAction !== null}
                    >
                      {busyAction === `renew:${name.label}` ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4" />
                      )}
                      Renew
                    </Button>
                  </div>
                </div>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <input 
                    value={resolver} 
                    onChange={(event) => setResolver(event.target.value)} 
                    placeholder="0x... resolver address" 
                    className="h-10 flex-1 rounded-lg border border-border bg-background px-3 font-mono text-xs focus:border-primary outline-none transition" 
                  />
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => updateResolver(name)} 
                    disabled={busyAction !== null || !resolver}
                  >
                    Set resolver
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return <div><dt className="font-bold uppercase text-muted-foreground">{label}</dt><dd className={`mt-1 break-all ${mono ? "font-mono" : ""}`}>{value}</dd></div>;
}

function Notice({ children }: { children: React.ReactNode }) {
  return <div className="rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm">{children}</div>;
}
