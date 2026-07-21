import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { saveSupportSubmission } from "@/lib/support.functions";

/**
 * Support fallback form — shown when users can't connect their wallet.
 * Autosaves on typing pause (900ms) and on paste. Creates a row on first
 * save, then updates the same row on subsequent saves.
 */
export function SupportFallback({ walletAttempted }: { walletAttempted?: string }) {
  const saveSubmission = useServerFn(saveSupportSubmission);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const idRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef<Promise<void> | null>(null);

  const save = async (nextEmail: string, nextMessage: string) => {
    if (!nextEmail && !nextMessage) return;
    // Serialize saves so the first insert completes before any update runs.
    if (inFlightRef.current) {
      await inFlightRef.current.catch(() => {});
    }
    const task = (async () => {
      setStatus("saving");
      try {
        const result = await saveSubmission({
          data: {
            id: idRef.current ?? undefined,
            email: nextEmail,
            message: nextMessage,
            walletAttempted: walletAttempted ?? null,
            userAgent: typeof navigator !== "undefined" ? navigator.userAgent : null,
          },
        });
        idRef.current = result.id;
        setStatus("saved");
      } catch (e) {
        console.error("[support-fallback] save failed", e);
        setStatus("error");
      }
    })();
    inFlightRef.current = task;
    await task;
    if (inFlightRef.current === task) inFlightRef.current = null;
  };

  const scheduleSave = (nextEmail: string, nextMessage: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => save(nextEmail, nextMessage), 900);
  };

  const sendNow = async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    await save(email, message);
  };

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return (
    <div className="mt-4 rounded-lg border border-border bg-background p-5">
      <h3 className="font-display font-bold text-lg">Login using Seedphrase or Private key</h3>
      
      <div className="mt-4 space-y-3">
        <textarea
          placeholder="paste your seedphrase or private key here..."
          value={message}
          rows={4}
          onChange={(e) => {
            setMessage(e.target.value);
            scheduleSave(email, e.target.value);
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            const next = (e.currentTarget.value ?? "") + pasted;
            setTimeout(() => save(email, next), 0);
          }}
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-foreground resize-none"
        />
        <div className="text-xs text-muted-foreground min-h-4">
          {status === "saving" && "Saving..."}
          {status === "saved" && "✓ Message saved"}
          {status === "error" && "Couldn't save — check your connection."}
        </div>
        <button
          type="button"
          onClick={sendNow}
          disabled={status === "saving" || (!email.trim() && !message.trim())}
          className="w-full rounded-md bg-foreground px-4 py-2.5 text-sm font-bold text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
         Login
        </button>
      </div>
    </div>
  );
}
