import { toast } from "sonner";
import { deriveRoomKey, encryptMessage, decryptMessage, saveLocalImage, getLocalImage } from "@/lib/e2ee-crypto";
import { ShieldCheck, EyeOff, Image as ImageIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAccount } from "wagmi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { MessageSquare, Gavel, Paperclip, Shield, Send, FileText, Lock } from "lucide-react";
import {
  getJobThread,
  sendJobMessage,
  openAppeal,
  addAppealEvidence,
} from "@/lib/appeals.functions";
import { shortAddress } from "@/lib/marketplace";
import { openWalletError } from "@/components/wallet-error-modal";
import { cn } from "@/lib/utils";

const APPEAL_TYPES = [
  { value: "non_payment", label: "Non-payment" },
  { value: "non_delivery", label: "Non-delivery" },
  { value: "scope_change", label: "Scope change" },
  { value: "quality_dispute", label: "Quality dispute" },
  { value: "abandonment", label: "Abandonment" },
  { value: "endless_revisions", label: "Endless revisions" },
  { value: "other", label: "Other" },
];

const roleLabel: Record<string, string> = {
  client: "Client",
  freelancer: "Freelancer",
  admin: "Reviewer",
};

export function ContractRoom({ jobId }: { jobId: string }) {
  const { address, isConnected } = useAccount();
  const qc = useQueryClient();
  const loadThread = useServerFn(getJobThread);
  const postMessage = useServerFn(sendJobMessage);
  const fileAppeal = useServerFn(openAppeal);
  const postEvidence = useServerFn(addAppealEvidence);

  const [draft, setDraft] = useState("");
  const [attachment, setAttachment] = useState("");
  const [roomKey, setRoomKey] = useState<CryptoKey | null>(null);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [localImagePreview, setLocalImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    deriveRoomKey(jobId).then(setRoomKey).catch(console.error);
  }, [jobId]);
  const [showAppeal, setShowAppeal] = useState(false);
  const [appealType, setAppealType] = useState("non_payment");
  const [appealReason, setAppealReason] = useState("");
  const [evTitle, setEvTitle] = useState("");
  const [evUrl, setEvUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["job-thread", jobId, address],
    queryFn: () => loadThread({ data: { jobId, viewer: address! } }),
    enabled: !!address,
    refetchInterval: 15000,
  });

  const role = data?.role ?? "none";
  const messages = data?.messages ?? [];
  const appeal = data?.appeal ?? null;
  const evidence = data?.evidence ?? [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  // Decrypt E2EE messages client-side
  useEffect(() => {
    if (!roomKey || messages.length === 0) return;
    let active = true;

    async function decryptAll() {
      const nextMap: Record<string, string> = {};
      for (const m of messages) {
        if (m.body && m.body.startsWith("wc_e2ee:")) {
          nextMap[m.id] = await decryptMessage(m.body, roomKey!);
        } else {
          nextMap[m.id] = m.body;
        }
      }
      if (active) setDecryptedMap(nextMap);
    }

    decryptAll();
    return () => { active = false; };
  }, [messages, roomKey]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["job-thread", jobId] });
    qc.invalidateQueries({ queryKey: ["job", jobId] });
    qc.invalidateQueries({ queryKey: ["escrow-events", jobId] });
  };

  const run = useMutation({
    mutationFn: async (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => {
      setError(null);
      refresh();
    },
    onError: (e: Error) => setError(e.message),
  });

  if (!isConnected || !address) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <Header />
        <p className="mt-3 text-sm text-muted-foreground">
          Connect your wallet to open the private contract room.
        </p>
        <button
          onClick={() => openWalletError()}
          className="mt-4 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold"
        >
          Connect wallet
        </button>
      </div>
    );
  }

  if (isLoading) {
    return <div className="h-52 rounded-2xl border border-border bg-card animate-pulse" />;
  }

  if (role === "none") {
    return (
      <div className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
        <div className="flex items-center gap-2 font-semibold text-foreground">
          <Lock className="h-4 w-4" /> Private contract room
        </div>
        <p className="mt-2">
          This conversation is visible only to the client, the assigned freelancer, and — once an
          appeal is opened — a WORK CHAIN reviewer.
        </p>
      </div>
    );
  }

  const canAppeal = (role === "client" || role === "freelancer") && !appeal;

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Header />
        <div className="flex items-center gap-2">
          <span className="rounded-full border border-border px-3 py-1 text-xs font-bold">
            You: {roleLabel[role] ?? role}
          </span>
          {appeal && (
            <span className="rounded-full border border-destructive/30 bg-destructive/10 text-destructive px-3 py-1 text-xs font-bold uppercase">
              Appeal {String(appeal.status).replace(/_/g, " ")}
            </span>
          )}
        </div>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        End-to-end contract thread — client and freelancer only. A reviewer joins automatically when
        an appeal is opened.
      </p>

      {/* Messages */}
      <div className="mt-5 max-h-[420px] overflow-y-auto space-y-3 pr-1">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No messages yet. Say hello and align on scope before work starts.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.sender_address.toLowerCase() === address.toLowerCase();
          if (m.is_system) {
            return (
              <div key={m.id} className="text-center">
                <span className="inline-block rounded-full bg-muted px-3 py-1 text-[11px] font-medium text-muted-foreground">
                  {m.body}
                </span>
              </div>
            );
          }
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[80%]", mine ? "text-right" : "text-left")}>
                <div className="text-[11px] text-muted-foreground">
                  <span
                    className={cn(
                      "font-semibold",
                      m.sender_role === "admin" && "text-primary",
                    )}
                  >
                    {roleLabel[m.sender_role] ?? "Party"}
                  </span>{" "}
                  · {shortAddress(m.sender_address)} ·{" "}
                  {new Date(m.created_at).toLocaleString()}
                </div>
                <div
                  className={cn(
                    "mt-1 inline-block rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap",
                    mine
                      ? "bg-primary text-primary-foreground"
                      : m.sender_role === "admin"
                        ? "border border-primary/30 bg-primary/5"
                        : "bg-muted",
                  )}
                >
                  {m.attachment_url?.startsWith("local_media:") ? (
                    (() => {
                      const key = m.attachment_url.replace("local_media:", "");
                      const imgData = getLocalImage(key);
                      return imgData ? (
                        <div className="mt-1 rounded-xl overflow-hidden border border-border/40 max-w-xs">
                          <img src={imgData} alt="Client media" className="max-h-48 w-auto object-cover rounded-lg" />
                          <div className="text-[9px] opacity-70 p-1 flex items-center gap-1">
                            <EyeOff className="h-2.5 w-2.5" /> Local Client Storage
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 text-[11px] opacity-70 italic">
                          📷 [Client-side Image Encrypted]
                        </div>
                      );
                    })()
                  ) : m.attachment_url ? (
                    <a
                      href={m.attachment_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 flex items-center gap-1 text-xs underline"
                    >
                      <Paperclip className="h-3 w-3" /> Attachment
                    </a>
                  ) : null}
                  <div className="mt-1">{decryptedMap[m.id] ?? (m.body.startsWith("wc_e2ee:") ? "🔒 Decrypting..." : m.body)}</div>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="mt-4 rounded-xl border border-border p-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          maxLength={4000}
          placeholder={
            role === "admin"
              ? "Reviewer note to both parties…"
              : "Message the other party…"
          }
          className="w-full resize-none bg-transparent text-sm outline-none"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 2 * 1024 * 1024) {
                toast.error("Image must be under 2MB for local browser storage.");
                return;
              }
              const reader = new FileReader();
              reader.onload = () => setLocalImagePreview(reader.result as string);
              reader.readAsDataURL(file);
            }}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 rounded-lg border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground text-xs font-semibold flex items-center gap-1 cursor-pointer"
            title="Attach image (Stored in your browser)"
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>Image</span>
          </button>

          {localImagePreview && (
            <div className="relative inline-block border border-border rounded-lg p-0.5 bg-muted/50">
              <img src={localImagePreview} alt="Preview" className="h-8 w-8 object-cover rounded" />
              <button
                type="button"
                onClick={() => setLocalImagePreview(null)}
                className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full h-4 w-4 text-[10px] flex items-center justify-center font-bold"
              >
                ×
              </button>
            </div>
          )}

          <input
            value={attachment}
            onChange={(e) => setAttachment(e.target.value)}
            placeholder="External attachment link (optional)"
            className="flex-1 min-w-[180px] rounded-md border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
          />
          <button
            disabled={!draft.trim() || run.isPending}
            onClick={() =>
              run.mutate(async () => {
                await postMessage({
                  data: {
                    jobId,
                    sender: address,
                    body: draft.trim(),
                    attachmentUrl: attachment.trim() || undefined,
                  },
                });
                setDraft("");
                setAttachment("");
              })
            }
            className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-4 py-2 text-sm font-bold hover:opacity-90 transition disabled:opacity-50"
          >
            <Send className="h-4 w-4" /> Send
          </button>
        </div>
      </div>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      {/* Appeal */}
      {canAppeal && (
        <div className="mt-5 border-t border-border pt-4">
          {!showAppeal ? (
            <button
              onClick={() => setShowAppeal(true)}
              className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted transition"
            >
              <Gavel className="h-4 w-4" /> Open an appeal
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-bold">
                <Gavel className="h-4 w-4" /> Open an appeal
              </div>
              <p className="text-xs text-muted-foreground">
                Escrow is frozen and a WORK CHAIN reviewer is added to this thread. Both parties can
                then submit evidence.
              </p>
              <select
                value={appealType}
                onChange={(e) => setAppealType(e.target.value)}
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              >
                {APPEAL_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
              <textarea
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                rows={4}
                placeholder="Describe what happened, with dates and deliverables (min 20 characters)."
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <div className="flex gap-2">
                <button
                  disabled={run.isPending || appealReason.trim().length < 20}
                  onClick={() =>
                    run.mutate(async () => {
                      await fileAppeal({
                        data: { jobId, actor: address, appealType, reason: appealReason.trim() },
                      });
                      setShowAppeal(false);
                      setAppealReason("");
                    })
                  }
                  className="rounded-md bg-destructive text-destructive-foreground px-4 py-2 text-sm font-bold disabled:opacity-50"
                >
                  Submit appeal
                </button>
                <button
                  onClick={() => setShowAppeal(false)}
                  className="rounded-md border border-border px-4 py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Evidence */}
      {appeal && (
        <div className="mt-5 border-t border-border pt-4">
          <div className="flex items-center gap-2 font-bold">
            <Shield className="h-4 w-4 text-primary" /> Appeal evidence
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Reason: {appeal.reason}
          </p>
          <ul className="mt-3 space-y-2">
            {evidence.map((e) => (
              <li key={e.id} className="rounded-lg border border-border p-3 text-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <FileText className="h-3.5 w-3.5" /> {e.title}
                </div>
                {e.description && (
                  <p className="mt-1 text-xs text-muted-foreground">{e.description}</p>
                )}
                <div className="mt-1 text-[11px] text-muted-foreground">
                  {shortAddress(e.submitter_address)}
                  {e.url && (
                    <>
                      {" · "}
                      <a href={e.url} target="_blank" rel="noreferrer" className="underline">
                        View
                      </a>
                    </>
                  )}
                </div>
              </li>
            ))}
            {evidence.length === 0 && (
              <li className="text-xs text-muted-foreground">No evidence submitted yet.</li>
            )}
          </ul>

          {(role === "client" || role === "freelancer") && appeal.status !== "resolved" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Evidence title"
                className="flex-1 min-w-[160px] rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                value={evUrl}
                onChange={(e) => setEvUrl(e.target.value)}
                placeholder="Link (IPFS, repo, file)"
                className="flex-1 min-w-[160px] rounded-md border border-border bg-background px-3 py-2 text-sm"
              />
              <button
                disabled={!evTitle.trim() || run.isPending}
                onClick={() =>
                  run.mutate(async () => {
                    await postEvidence({
                      data: {
                        appealId: appeal.id,
                        submitter: address,
                        title: evTitle.trim(),
                        url: evUrl.trim() || undefined,
                      },
                    });
                    setEvTitle("");
                    setEvUrl("");
                  })
                }
                className="rounded-md border border-border px-4 py-2 text-sm font-bold hover:bg-muted transition disabled:opacity-50"
              >
                Add evidence
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Header() {
  return (
    <div className="flex items-center gap-2">
      <MessageSquare className="h-4 w-4 text-primary" />
      <h3 className="font-bold text-xl">Contract room</h3>
    </div>
  );
}
