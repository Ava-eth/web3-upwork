import { useEffect, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useConnect, useDisconnect, useAccount } from "wagmi";
import { useConnectModal, useAccountModal } from "@rainbow-me/rainbowkit";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, ChevronDown, LogOut, User, Wallet } from "lucide-react";
import { getProfile, shortAddress } from "@/lib/marketplace";
import { fullName, getPreferredWnsLabel, lookupName } from "@/lib/wns";

export function openWalletError(message?: string) {
  toast.error(message ?? "Connect your wallet to continue");
}

/** Universal wallet connect button with fallback connector support. */
export function UserConnectButton() {
  const hydrated = useHydrated();
  const { openConnectModal } = useConnectModal();
  const { openAccountModal } = useAccountModal();
  const { disconnectAsync } = useDisconnect();
  const { connect, connectors } = useConnect();
  const { isConnected, address, isConnecting, isReconnecting } = useAccount();

  const handleConnect = () => {
    if (openConnectModal) {
      openConnectModal();
    } else if (connectors.length > 0) {
      const injected = connectors.find((c) => c.id === "injected" || c.type === "injected") ?? connectors[0];
      connect({ connector: injected });
    } else {
      toast.error("No wallet detected. Install MetaMask or open in a Web3 browser.");
    }
  };

  if (hydrated && isConnected && address) {
    return (
      <WalletAccountPill
        address={address}
        onDisconnect={() => disconnectAsync().catch(() => {})}
        onManage={openAccountModal}
      />
    );
  }

  // Only show busy spinner if actively clicking to connect, avoiding long reconnect locks on page load
  const busy = hydrated && isConnecting;

  return (
    <button
      type="button"
      onClick={handleConnect}
      className="inline-flex items-center gap-2 rounded-xl bg-foreground px-3.5 py-2 text-xs font-bold text-background shadow-xs transition hover:opacity-90 active:scale-95 cursor-pointer disabled:opacity-60"
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wallet className="h-3.5 w-3.5" />}
      <span>{busy ? "Connecting..." : "Connect Wallet"}</span>
    </button>
  );
}

/** Unified account control: username (or short address) + disconnect in one pill. */
function WalletAccountPill({
  address,
  onDisconnect,
  onManage,
}: {
  address: string;
  onDisconnect: () => void;
  onManage?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address),
    enabled: !!address,
  });
  const [preferredLabel, setPreferredLabel] = useState<string | null>(null);
  useEffect(() => {
    const sync = () => setPreferredLabel(getPreferredWnsLabel());
    sync();
    window.addEventListener("workchain:wns-updated", sync);
    return () => window.removeEventListener("workchain:wns-updated", sync);
  }, []);
  const { data: preferredName } = useQuery({
    queryKey: ["wns-preferred-name", preferredLabel, address],
    queryFn: async () => {
      if (!preferredLabel) return null;
      const record = await lookupName(preferredLabel);
      return record.taken && record.owner.toLowerCase() === address.toLowerCase() ? fullName(preferredLabel) : null;
    },
    enabled: !!preferredLabel,
    retry: false,
  });
  const name = profile?.display_name?.trim();
  const label = preferredName ?? (name && name.length > 0 ? name : shortAddress(address));

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [open]);

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex max-w-[11rem] items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-sm font-semibold shadow-sm transition hover:-translate-y-px hover:shadow-md"
      >
        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted">
          <User className="h-3 w-3" />
        </span>
        <span className={`truncate ${preferredName || name ? "" : "font-mono text-xs"}`}>{label}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-popover shadow-lg">
          <div className="border-b border-border px-3 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Signed in as</div>
            <div className="mt-0.5 truncate text-sm font-semibold">{label}</div>
            {name && <div className="truncate font-mono text-[11px] text-muted-foreground">{shortAddress(address)}</div>}
          </div>
          {onManage && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onManage();
              }}
              className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-muted"
            >
              <Wallet className="h-4 w-4" /> Wallet details
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onDisconnect();
            }}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-muted"
          >
            <LogOut className="h-4 w-4" /> Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
