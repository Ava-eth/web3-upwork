import { useState, useEffect, useRef } from "react";
import { Lock, Send, Flame, ShieldCheck } from "lucide-react";
import { useAccount } from "wagmi";

interface BurnerMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
}

interface BurnerChatProps {
  jobId: string;
  isPremiumUser: boolean;
}

export function BurnerChat({ jobId, isPremiumUser }: BurnerChatProps) {
  const { address } = useAccount();
  const [messages, setMessages] = useState<BurnerMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Local memory ephemeral channel
    const channel = new BroadcastChannel(`burner_chat_${jobId}`);
    channel.onmessage = (event) => {
      if (event.data?.text) {
        setMessages((prev) => [...prev, event.data]);
      }
    };
    return () => channel.close();
  }, [jobId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !address || !isPremiumUser) return;

    const msg: BurnerMessage = {
      id: crypto.randomUUID(),
      sender: address,
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, msg]);
    setInputText("");

    try {
      const channel = new BroadcastChannel(`burner_chat_${jobId}`);
      channel.postMessage(msg);
      channel.close();
    } catch {
      // fallback
    }
  };

  if (!isPremiumUser) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <Flame className="h-8 w-8 text-amber-500 mx-auto mb-2" />
        <h3 className="font-bold text-base text-foreground">Anonymous Burner Chat</h3>
        <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
          Requires Staked/Premium WORK status for both parties to unlock zero-persistence anonymous communication.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-amber-500" />
          <div>
            <h3 className="font-bold text-base text-foreground flex items-center gap-1.5">
              Anonymous Burner Chat <span className="text-[10px] font-black uppercase bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full">Ephemeral</span>
            </h3>
            <p className="text-xs text-muted-foreground">Zero database persistence • Staked Premium Secured</p>
          </div>
        </div>
        <ShieldCheck className="h-5 w-5 text-emerald-500" />
      </div>

      {/* Messages */}
      <div className="mt-4 h-64 overflow-y-auto space-y-3 p-2 rounded-xl bg-muted/40 border border-border">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
            No messages yet. Send an ephemeral message to coordinate delivery details.
          </div>
        ) : (
          messages.map((m) => {
            const isMe = m.sender.toLowerCase() === address?.toLowerCase();
            return (
              <div key={m.id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-2 text-xs font-medium ${
                    isMe ? "bg-foreground text-background" : "bg-card border border-border text-foreground"
                  }`}
                >
                  {m.text}
                </div>
                <span className="text-[9px] text-muted-foreground mt-0.5 px-1">{m.timestamp}</span>
              </div>
            );
          })
        )}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={handleSend} className="mt-4 flex gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Type an ephemeral message..."
          className="flex-1 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold outline-none focus:border-primary"
        />
        <button
          type="submit"
          disabled={!inputText.trim()}
          className="rounded-xl bg-foreground px-4 py-2 text-xs font-bold text-background transition hover:opacity-90 disabled:opacity-50 inline-flex items-center gap-1"
        >
          <Send className="h-3.5 w-3.5" /> Send
        </button>
      </form>
    </div>
  );
}
