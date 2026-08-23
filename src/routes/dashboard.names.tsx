import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, useSwitchChain, useWriteContract } from "wagmi";
import { getAddress, isAddress, type Address } from "viem";
import { AtSign, CalendarClock, Check, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
  MAX_DURATION_SECONDS,
  MIN_DURATION_SECONDS,
  normalizeLabel,
  rememberWnsLabel,
  setPreferredWnsLabel,
  validateLabel,
  YEAR_SECONDS,
  type NameRecord,
} from "@/lib/wns";
import { l2Client } from "@/lib/l2-chain";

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
  const [searchedLabel, setSearchedLabel] = useState("");
  const [years, setYears] = useState(1);
  const [resolver, setResolver] = useState("");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [savedLabels, setSavedLabels] = useState<string[]>([]);

  useEffect(() => setSavedLabels(getSavedWnsLabels()), []);

  const validation = input ? validateLabel(input) : null;
  const search = useQuery({
    queryKey: ["wns-name", searchedLabel],
    queryFn: () => lookupName(searchedLabel),
    enabled: !!searchedLabel && !validateLabel(searchedLabel),
    retry: false,
  });
  const price = useQuery({
    queryKey: ["wns-price"],
    queryFn: getPricePerYear,
    enabled: isWnsConfigured,
    retry: false,
  });
  const saved = useQuery({
    queryKey: ["wns-owned", savedLabels, address],
    queryFn: async () => Promise.all(savedLabels.map(lookupName)),
    enabled: !!address && savedLabels.length > 0,
    retry: false,
  });

  const duration = Math.min(MAX_DURATION_SECONDS, Math.max(MIN_DURATION_SECONDS, years * YEAR_SECONDS));
  const registrationFee = useMemo(
    () => (price.data === undefined ? null : feeFor(price.data, duration)),
    [price.data, duration],
  );
  const ownedNames = (saved.data ?? []).filter(
    (record) => record.taken && !!address && record.owner.toLowerCase() === address.toLowerCase(),
  );

  async function ensureChain() {
    if (chainId !== WNS_CHAIN_ID) await switchChainAsync({ chainId: WNS_CHAIN_ID });
  }

  async function submitWrite(action: string, request: Parameters<typeof writeContractAsync>[0], success: string) {
    if (!address) return toast.error("Connect your wallet first.");
    setBusyAction(action);
    try {
      await ensureChain();
      const hash = await writeContractAsync(request);
      toast.info("Transaction submitted. Waiting for Workchain confirmation.");
      await l2Client.waitForTransactionReceipt({ hash });
      await queryClient.invalidateQueries({ queryKey: ["wns-name"] });
      await queryClient.invalidateQueries({ queryKey: ["wns-owned"] });
      toast.success(success);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Transaction failed.";
      toast.error(message);
      throw error;
    } finally {
      setBusyAction(null);
    }
  }

  async function registerName(record: NameRecord) {
    if (!address || registrationFee === null) return;
    await submitWrite(
      "register",
      {
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "register",
        args: [record.label, getAddress(address), BigInt(duration)],
        value: BigInt(registrationFee),
        chainId: WNS_CHAIN_ID,
      },
      `${record.name} is registered.`,
    ).then(() => {
      rememberWnsLabel(record.label);
      setSavedLabels(getSavedWnsLabels());
    }).catch(() => undefined);
  }

  async function renewName(record: NameRecord) {
    if (registrationFee === null) return;
    await submitWrite(
      `renew:${record.label}`,
      {
        address: WNS_ADDRESS,
        abi: WNS_ABI,
        functionName: "renew",
        args: [record.nameHash, BigInt(duration)],
        value: BigInt(registrationFee),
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

      <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!validation && input) setSearchedLabel(normalizeLabel(input));
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <AtSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="yourname.work"
              className="h-11 w-full rounded-md border border-border bg-background pl-10 pr-16 text-sm outline-none focus:border-foreground"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">.work</span>
          </div>
          <Button type="submit" size="lg" disabled={!input || !!validation || search.isFetching}>
            <Search /> {search.isFetching ? "Checking" : "Search"}
          </Button>
        </form>
        {validation && <p className="mt-2 text-xs text-destructive">{validation}</p>}

        {record && (
          <div className="mt-5 border-t border-border pt-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-2xl font-black">{record.name}</div>
                <div className={`mt-1 text-sm font-semibold ${record.available ? "text-success" : "text-muted-foreground"}`}>
                  {record.available ? "Available" : `Registered until ${formatExpiry(record.expiresAt)}`}
                </div>
              </div>
              {record.available && address && registrationFee !== null && (
                <Button onClick={() => registerName(record)} disabled={busyAction !== null}>
                  {busyAction === "register" ? <RefreshCw className="animate-spin" /> : <Check />}
                  Register · {formatWorkAmount(registrationFee)} WORK
                </Button>
              )}
            </div>
            {record.taken && (
              <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <Detail label="Owner" value={record.owner} mono />
                <Detail label="Resolver" value={record.resolver} mono />
              </dl>
            )}
          </div>
        )}
      </section>

      <section className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-bold">Registration period</h2>
            <p className="mt-1 text-xs text-muted-foreground">Registration and renewal fees are paid in native WORK.</p>
          </div>
          <label className="text-xs font-bold text-muted-foreground">
            Years
            <select value={years} onChange={(event) => setYears(Number(event.target.value))} className="ml-2 rounded-md border border-border bg-background px-3 py-2 text-foreground">
              {[1, 2, 3, 5, 10].map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">My names</h2>
            <p className="mt-1 text-xs text-muted-foreground">Names registered from this device and verified against the live registry.</p>
          </div>
        </div>
        {ownedNames.length === 0 ? (
          <div className="mt-3 rounded-lg border border-dashed border-border px-5 py-10 text-center text-sm text-muted-foreground">No verified .work names found for this wallet.</div>
        ) : (
          <div className="mt-3 grid gap-3">
            {ownedNames.map((name) => (
              <article key={name.nameHash} className="rounded-lg border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black">{name.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarClock className="h-3.5 w-3.5" /> Expires {formatExpiry(name.expiresAt)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setPreferredWnsLabel(name.label); toast.success(`${name.name} is now your display name.`); }}>Use as identity</Button>
                    <Button variant="outline" size="sm" onClick={() => renewName(name)} disabled={busyAction !== null}>Renew</Button>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input value={resolver} onChange={(event) => setResolver(event.target.value)} placeholder="0x resolver address" className="h-9 flex-1 rounded-md border border-border bg-background px-3 font-mono text-xs" />
                  <Button size="sm" onClick={() => updateResolver(name)} disabled={busyAction !== null || !resolver}>Set resolver</Button>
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