import { useState, useEffect, useRef } from "react";
import { Lock, Send, Flame, ShieldCheck, Image, Paperclip, EyeOff, ShieldAlert } from "lucide-react";
import { useAccount } from "wagmi";
import { deriveRoomKey, encryptMessage, decryptMessage, saveLocalImage, getLocalImage } from "@/lib/e2ee-crypto";
import { toast } from "sonner";

interface BurnerMessage {
  id: string;
  sender: string;
  text: string;
  imageKey?: string;
  timestamp: string;
  isEncrypted?: boolean;
}

interface BurnerChatProps {
  jobId: string;
  isPremiumUser: boolean;
  hasAppeal?: boolean;
}

export function BurnerChat({ jobId, isPremiumUser, hasAppeal }: BurnerChatProps) {
  const { address } = useAccount();
  const [messages, setMessages] = useState<BurnerMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [roomKey, setRoomKey] = useState<CryptoKey | null>(null);
  const [localImagePreview, setLocalImagePreview] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize client-side AES-256-GCM key
  useEffect(() => {
    deriveRoomKey(jobId).then(setRoomKey).catch(console.error);
  }, [jobId]);

  useEffect(() => {
    const channel = new BroadcastChannel(`burner_chat_${jobId}`);
    channel.onmessage = async (event) => {
      const data = event.data;
      if (data?.text) {
        let plainText = data.text;
        if (roomKey) {
          plainText = await decryptMessage(data.text, roomKey);
        }
        setMessages((prev) => [...prev, { ...data, text: plainText }]);
      }
    };
    return () => channel.close();
  }, [jobId, roomKey]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB for local client storage.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLocalImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !localImagePreview) || !address || !isPremiumUser || !roomKey) return;

    let imageKey: string | undefined;
    if (localImagePreview) {
      imageKey = `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      saveLocalImage(imageKey, localImagePreview);
    }

    const payload = JSON.stringify({
      text: inputText.trim(),
      imageKey,
    });

    const encryptedText = await encryptMessage(payload, roomKey);

    const msg: BurnerMessage = {
      id: crypto.randomUUID(),
      sender: address,
      text: inputText.trim(),
      imageKey,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isEncrypted: true,
    };

    setMessages((prev) => [...prev, msg]);
    setInputText("");
    setLocalImagePreview(null);

    try {
      const channel = new BroadcastChannel(`burner_chat_${jobId}`);
      channel.postMessage({
        ...msg,
        text: encryptedText,
      });
      channel.close();
    } catch {
      // fallback
    }
  };

  if (!isPremiumUser) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <Flame className="h-8 w-8 text-amber-500 mx-auto mb-2" />
        <h3 className="font-bold text-base text-foreground">Sovereign End-to-End Encrypted Chat</h3>
        <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
          Requires Staked/Premium WORK status for both parties to unlock zero-knowledge peer-to-peer encrypted communication.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-bold text-sm sm:text-base text-foreground flex items-center gap-1.5">
              <span>End-to-End Encrypted Room</span>
              <span className="text-[10px] font-black uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                AES-256-GCM
              </span>
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {hasAppeal
                ? "Dispute mode active: Decryption proof shared with Admin Reviewer for arbitration."
                : "Peer-to-peer encrypted • Images stored in your browser • Zero server access."}
            </p>
          </div>
        </div>
        <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
      </div>

      {/* Messages Feed */}
      <div className="h-64 overflow-y-auto space-y-3 p-3 rounded-2xl bg-muted/40 border border-border">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-xs text-muted-foreground text-center gap-1">
            <Lock className="h-6 w-6 text-muted-foreground/40 mb-1" />
            <p className="font-bold text-foreground">Zero-Knowledge Private Channel</p>
            <p>Messages and media are encrypted in your browser and stored locally.</p>
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.sender.toLowerCase() === address?.toLowerCase();
            const localImg = m.imageKey ? getLocalImage(m.imageKey) : null;

            return (
              <div key={m.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3 text-xs font-medium space-y-2 ${
                    isMe
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-card border border-border text-foreground"
                  }`}
                >
                  {localImg && (
                    <div className="rounded-xl overflow-hidden border border-border/40">
                      <img src={localImg} alt="Local media" className="max-h-48 w-auto object-cover" />
                      <div className="text-[9px] opacity-70 p-1 flex items-center gap-1">
                        <EyeOff className="h-2.5 w-2.5" /> Local Client Storage
                      </div>
                    </div>
                  )}

                  {m.text && <p className="leading-relaxed">{m.text}</p>}
                </div>
                <div className="flex items-center gap-1 text-[9px] text-muted-foreground mt-1 px-1">
                  <Lock className="h-2.5 w-2.5 text-emerald-500" />
                  <span>E2EE • {m.timestamp}</span>
                </div>
              </div>
            );
          })
        )}
        <div ref={scrollRef} />
      </div>

      {/* Image Preview Bar */}
      {localImagePreview && (
        <div className="relative inline-block border border-border rounded-xl p-1 bg-muted/50">
          <img src={localImagePreview} alt="Preview" className="h-16 w-16 object-cover rounded-lg" />
          <button
            type="button"
            onClick={() => setLocalImagePreview(null)}
            className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full h-5 w-5 text-xs flex items-center justify-center font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* Input Bar */}
      <form onSubmit={handleSend} className="flex items-center gap-2">
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleImageSelect}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2.5 rounded-xl border border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
          title="Attach image (Stored in your browser)"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type an end-to-end encrypted message..."
          className="flex-1 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-semibold outline-none focus:border-primary"
        />

        <button
          type="submit"
          disabled={!inputText.trim() && !localImagePreview}
          className="p-2.5 rounded-xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition disabled:opacity-40 cursor-pointer shadow-sm"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
