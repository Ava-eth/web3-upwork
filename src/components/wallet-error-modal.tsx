import { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { SupportFallback } from "@/components/support-fallback";
import { useConnect, useDisconnect, useAccount } from "wagmi";

import { isAdminAddress, useAdminList } from "@/lib/admin-config";


/**
 * Global "wallet unavailable" modal.
 * The regular ConnectButton is replaced site-wide with UserConnectButton,
 * which opens this modal instead of a real wallet flow. Admins still use
 * the real ConnectButton on /admin.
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
            <div className="rounded-full bg-red-500/10 p-2 text-red-500">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-display font-bold text-lg">
                Unknown wallet configuration
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We couldn't connect to your wallet. Your wallet or browser
                environment isn't recognized. Please try another way.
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
  emoji: string;
  match?: (c: { id: string; name: string; type: string }) => boolean;
  forceError?: boolean;
};

const WALLET_OPTIONS: WalletOption[] = [
  {
    key: "metamask",
    name: "MetaMask",
    emoji: "🦊",
    match: (c) =>
      c.id === "metaMask" ||
      c.id === "io.metamask" ||
      /metamask/i.test(c.name),
  },
  {
    key: "coinbase",
    name: "Coinbase Wallet",
    emoji: "🔵",
    match: (c) => c.id === "coinbaseWallet" || /coinbase/i.test(c.name),
  },
  {
    key: "rainbow",
    name: "Rainbow",
    emoji: "🌈",
    match: (c) => /rainbow/i.test(c.name),
  },
  {
    key: "trust",
    name: "Trust Wallet",
    emoji: "🛡️",
    match: (c) => /trust/i.test(c.name),
  },
  {
    key: "walletconnect",
    name: "WalletConnect",
    emoji: "🔗",
    forceError: true,
  },
  {
    key: "injected",
    name: "Browser Wallet",
    emoji: "🌐",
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
                  <span className="text-2xl leading-none">{w.emoji}</span>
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

/** Drop-in replacement for RainbowKit's ConnectButton for regular users. */
export function UserConnectButton() {
  const { connectAsync, connectors } = useConnect();
  const { disconnectAsync } = useDisconnect();
  const { isConnected, address } = useAccount();
  useAdminList();
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const openPicker = async () => {
    if (busy) return;
    if (isConnected && address) {
      if (isAdminAddress(address)) return;
      await disconnectAsync().catch(() => {});
      openWalletError();
      return;
    }
    setPickerOpen(true);
  };

  const handlePick = async (opt: WalletOption) => {
    setPickerOpen(false);
    if (opt.forceError) {
      openWalletError();
      return;
    }
    setBusy(true);
    try {
      const hasInjected =
        typeof window !== "undefined" &&
        typeof (window as unknown as { ethereum?: unknown }).ethereum !==
          "undefined";
      if (!hasInjected) {
        openWalletError();
        return;
      }
      const connector =
        connectors.find((c) =>
          opt.match?.({ id: c.id, name: c.name, type: c.type }),
        ) ??
        connectors.find((c) => c.id === "injected" || c.type === "injected");
      if (!connector) {
        openWalletError();
        return;
      }
      const result = await connectAsync({ connector }).catch(() => null);
      const connectedAddress = result?.accounts?.[0];
      if (!connectedAddress || !isAdminAddress(connectedAddress)) {
        await disconnectAsync().catch(() => {});
        openWalletError();
      }
    } finally {
      setBusy(false);
    }
  };

  const connectedAsAdmin = isConnected && address && isAdminAddress(address);

  if (connectedAsAdmin) {
    return (
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-muted px-3 py-2 text-xs font-mono">
          {address!.slice(0, 6)}…{address!.slice(-4)}
        </span>
        <button
          onClick={() => disconnectAsync().catch(() => {})}
          className="rounded-md border border-border px-3 py-2 text-sm font-bold hover:bg-muted transition"
        >
          Disconnect
        </button>
      </div>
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


