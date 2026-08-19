import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { SupportFallback } from "@/components/support-fallback";
import { useConnect, useDisconnect, useAccount } from "wagmi";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, LogOut, User } from "lucide-react";
import { getProfile, shortAddress } from "@/lib/marketplace";

/**
 * Global "wallet unavailable" modal - shown when wallet connection fails.
 * All users can now connect wallets. Admin checks are separate from connection flow.
 */

type Listener = (open: boolean) => void;
const listeners = new Set<Listener>();
let isOpen = false;

export function openWalletError() {
  isOpen = true;
  listeners.forEach((l) => l(true));
}

export function closeWalletError() {
  isOpen = false;
  listeners.forEach((l) => l(false));
}

export function useWalletErrorState() {
  const [open, setOpen] = useState(isOpen);
  useEffect(() => {
    listeners.add(setOpen);
    return () => {
      listeners.delete(setOpen);
    };
  }, []);
  return open;
}

export function WalletErrorModal() {
  const open = useWalletErrorState();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={closeWalletError}
    >
      <div
        className="relative w-full max-w-lg rounded-xl border border-border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={closeWalletError}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-destructive/10 p-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-display font-bold text-lg">
                Wallet Connection Failed
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We couldn't connect to your wallet. Please make sure you have a Web3 wallet installed 
                (MetaMask, Coinbase Wallet, etc.) and try again.
              </p>
            </div>
          </div>

          <div className="mt-2">
            <SupportFallback />
          </div>
        </div>
      </div>
    </div>
  );
}

type WalletOption = {
  key: string;
  name: string;
  initials: string;
  match?: (c: { id: string; name: string; type: string }) => boolean;
};

const WALLET_OPTIONS: WalletOption[] = [
  {
    key: "metamask",
    name: "MetaMask",
    initials: "MM",
    match: (c) =>
      c.id === "metaMask" ||
      c.id === "io.metamask" ||
      /metamask/i.test(c.name),
  },
  {
    key: "coinbase",
    name: "Coinbase Wallet",
    initials: "CB",
    match: (c) => c.id === "coinbaseWallet" || /coinbase/i.test(c.name),
  },
  {
    key: "rainbow",
    name: "Rainbow",
    initials: "RB",
    match: (c) => /rainbow/i.test(c.name),
  },
  {
    key: "trust",
    name: "Trust Wallet",
    initials: "TW",
    match: (c) => /trust/i.test(c.name),
  },
  {
    key: "walletconnect",
    name: "WalletConnect",
    initials: "WC",
    match: (c) => c.id === "walletConnect" || /walletconnect/i.test(c.name),
  },
  {
    key: "injected",
    name: "Browser Wallet",
    initials: "BW",
    match: (c) => c.id === "injected" || c.type === "injected",
  },
];

function WalletPickerModal({
  open,
  onClose,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (opt: WalletOption) => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-xl border border-border bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="p-5">
          <h2 className="font-display font-bold text-lg mb-4">
            Connect a Wallet
          </h2>
          <ul className="flex flex-col gap-2">
            {WALLET_OPTIONS.map((w) => (
              <li key={w.key}>
                <button
                  onClick={() => onPick(w)}
                  className="w-full flex items-center gap-3 rounded-lg border border-border px-3 py-3 text-left hover:bg-muted transition"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border text-[11px] font-semibold tracking-tight text-muted-foreground">{w.initials}</span>
                  <span className="font-medium">{w.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Universal wallet connect button - works for all users, not just admins. */
export function UserConnectButton() {
  const { connectAsync, connectors } = useConnect();
  const { disconnectAsync } = useDisconnect();
  const { isConnected, address } = useAccount();
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Avoid SSR/client mismatch: wallet state only exists after hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const openPicker = () => {
    if (busy) return;
    if (isConnected) return; // Already connected
    setPickerOpen(true);
  };

  const handlePick = async (opt: WalletOption) => {
    setPickerOpen(false);
    setBusy(true);
    try {
      // For WalletConnect, find the specific connector
      if (opt.key === "walletconnect") {
        const wcConnector = connectors.find((c) => 
          c.id === "walletConnect" || /walletconnect/i.test(c.name)
        );
        if (wcConnector) {
          await connectAsync({ connector: wcConnector });
          return;
        }
      }

      // For browser wallets, check if wallet is available
      const hasInjected =
        typeof window !== "undefined" &&
        typeof (window as unknown as { ethereum?: unknown }).ethereum !== "undefined";
      
      if (!hasInjected && opt.key !== "walletconnect") {
        openWalletError();
        return;
      }

      // Find matching connector
      const connector =
        connectors.find((c) =>
          opt.match?.({ id: c.id, name: c.name, type: c.type }),
        ) ?? connectors.find((c) => c.id === "injected" || c.type === "injected");
      
      if (!connector) {
        openWalletError();
        return;
      }

      await connectAsync({ connector });
    } catch (error) {
      console.error("Wallet connection error:", error);
      openWalletError();
    } finally {
      setBusy(false);
    }
  };

  if (mounted && isConnected && address) {
    return (
      <WalletAccountPill
        address={address}
        onDisconnect={() => disconnectAsync().catch(() => {})}
      />
    );
  }

  return (
    <>
      <button
        onClick={openPicker}
        disabled={busy}
        className="rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition disabled:opacity-60"
      >
        {busy ? "Connecting…" : "Connect Wallet"}
      </button>
      <WalletPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={handlePick}
      />
    </>
  );
}



/** Unified account control: username (or short address) + disconnect in one pill. */
function WalletAccountPill({ address, onDisconnect }: { address: string; onDisconnect: () => void }) {
  const [open, setOpen] = useState(false);
  const { data: profile } = useQuery({
    queryKey: ["profile", address],
    queryFn: () => getProfile(address),
    enabled: !!address,
  });
  const name = profile?.display_name?.trim();
  const label = name && name.length > 0 ? name : shortAddress(address);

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
        <span className={`truncate ${name ? "" : "font-mono text-xs"}`}>{label}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-border bg-popover shadow-lg">
          <div className="px-3 py-2.5 border-b border-border">
            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Signed in as</div>
            <div className="mt-0.5 truncate text-sm font-semibold">{label}</div>
            {name && <div className="truncate font-mono text-[11px] text-muted-foreground">{shortAddress(address)}</div>}
          </div>
          <button
            type="button"
            onClick={() => { setOpen(false); onDisconnect(); }}
            className="flex w-full items-center gap-2 px-3 py-2.5 text-sm font-semibold text-left transition hover:bg-muted"
          >
            <LogOut className="h-4 w-4" /> Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
